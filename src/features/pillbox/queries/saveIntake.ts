import { sql } from "drizzle-orm";

import { type Intake, WEEKDAYS } from "@/domain/intake";
import { toLocalDate } from "@/domain/intakeLog";
import { isIntakeEnded } from "@/domain/recurrence";
import { intakeLogTable, intakeMedTable, intakeTable } from "@/shared/database/schema";
import type { Database } from "@/shared/database/types";

import { getIntakeById } from "./getIntakeById";

export type IntakeToSave = Omit<Intake, "id" | "medQuantities"> & {
  id?: string;
  medQuantities: { medId: string; quantity: number }[];
};

function scheduleSignature(
  {
    time,
    days,
    frequency,
    interval,
    startsOn,
    endsOn,
    cycleOnDays,
    cycleOffDays,
  }: Omit<IntakeToSave, "medQuantities">,
  medQuantities: IntakeToSave["medQuantities"],
): string {
  return JSON.stringify({
    time: [time.hour, time.minute],
    days: WEEKDAYS.filter((weekday) => days.includes(weekday)),
    recurrence: [frequency, interval, startsOn, endsOn, cycleOnDays, cycleOffDays],
    medQuantities: [...medQuantities]
      .sort((first, second) => first.medId.localeCompare(second.medId))
      .map(({ medId, quantity }) => [medId, quantity]),
  });
}

function isScheduleChanged(current: Intake, intake: IntakeToSave): boolean {
  return (
    scheduleSignature(
      current,
      current.medQuantities.map(({ med, quantity }) => ({ medId: med.id, quantity })),
    ) !== scheduleSignature(intake, intake.medQuantities)
  );
}

function hasLogsBefore(database: Database, intakeId: string, localDate: string): boolean {
  const { count } = database.get<{ count: number }>(sql`
    SELECT COUNT(*) AS count
    FROM ${intakeLogTable}
    WHERE ${intakeLogTable.intakeId} = ${intakeId} AND ${intakeLogTable.expectedIntakeAt} < ${localDate}
  `);
  return count > 0;
}

function isRelaunched(current: Intake, intake: IntakeToSave, today: Date): boolean {
  return isIntakeEnded(current, today) && !isIntakeEnded(intake, today);
}

function needsNewVersion(
  database: Database,
  current: Intake | undefined,
  intake: IntakeToSave,
  today: Date,
): boolean {
  if (intake.id === undefined || current === undefined) {
    return false;
  }
  return (
    isRelaunched(current, intake, today) ||
    (isScheduleChanged(current, intake) && hasLogsBefore(database, intake.id, toLocalDate(today)))
  );
}

export function saveIntake(database: Database, intake: IntakeToSave, today: Date): string {
  const localDate = toLocalDate(today);
  const current = intake.id === undefined ? undefined : getIntakeById(database, intake.id);
  const startsOn =
    current !== undefined && isRelaunched(current, intake, today) ? localDate : intake.startsOn;
  const values = {
    hour: intake.time.hour,
    minute: intake.time.minute,
    days: intake.days,
    frequency: intake.frequency,
    interval: intake.interval,
    startsOn,
    endsOn: intake.endsOn,
    cycleOnDays: intake.cycleOnDays,
    cycleOffDays: intake.cycleOffDays,
    reminderIntervalMinutes: intake.reminderIntervalMinutes,
    sound: intake.sound,
  };

  return database.transaction((transaction) => {
    let intakeId: string;
    if (intake.id === undefined || needsNewVersion(transaction, current, intake, today)) {
      intakeId = transaction
        .insert(intakeTable)
        .values({ ...values, createdOn: localDate })
        .returning({ id: intakeTable.id })
        .get().id;
      if (intake.id !== undefined) {
        transaction
          .update(intakeTable)
          .set({ isArchived: true, archivedOn: localDate })
          .where(sql`${intakeTable.id} = ${intake.id}`)
          .run();
        transaction
          .update(intakeLogTable)
          .set({ intakeId })
          .where(
            sql`${intakeLogTable.intakeId} = ${intake.id} AND ${intakeLogTable.expectedIntakeAt} LIKE ${localDate} || '%'`,
          )
          .run();
      }
    } else {
      intakeId = intake.id;
      transaction
        .update(intakeTable)
        .set(values)
        .where(sql`${intakeTable.id} = ${intakeId}`)
        .run();
      transaction
        .delete(intakeMedTable)
        .where(sql`${intakeMedTable.intakeId} = ${intakeId}`)
        .run();
    }

    if (intake.medQuantities.length > 0) {
      transaction
        .insert(intakeMedTable)
        .values(intake.medQuantities.map(({ medId, quantity }) => ({ intakeId, medId, quantity })))
        .run();
    }
    return intakeId;
  });
}
