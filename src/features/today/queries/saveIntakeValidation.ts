import { sql } from "drizzle-orm";

import { type Intake, intakeDateOn } from "@/domain/intake";
import { type IntakeLogStatus, toLocalDate, toLocalDateTime } from "@/domain/intakeLog";
import type { Med } from "@/domain/med";
import { intakeLogTable } from "@/shared/database/schema";
import type { Database } from "@/shared/database/types";

import { findIntakeLog, getIntakeLogsOfDay } from "@/features/today/queries/getIntakeLogsOfDay";
import { insertIntakeLog } from "@/features/today/queries/insertIntakeLog";
import { updateStocksAfterStatusChange } from "@/features/today/queries/saveIntakeLogChange";

type IntakeValidation = {
  intake: Intake;
  status: IntakeLogStatus;
  intakeDay: Date;
  now: Date;
};

function writeValidation(
  database: Database,
  { intake, status, intakeDay, now }: IntakeValidation,
): string[] {
  const createdAt = toLocalDateTime(now);
  const existingLog = findIntakeLog(
    getIntakeLogsOfDay(database, toLocalDate(intakeDay)),
    intake.id,
  );
  if (existingLog === undefined) {
    insertIntakeLog(database, {
      intakeId: intake.id,
      status,
      expectedIntakeAt: toLocalDateTime(intakeDateOn(intakeDay, intake.time)),
      createdAt,
    });
    return updateStocksAfterStatusChange(database, intake, "none", status);
  }
  if (existingLog.status === status) {
    return [];
  }
  database
    .update(intakeLogTable)
    .set({ status, createdAt })
    .where(sql`${intakeLogTable.id} = ${existingLog.id}`)
    .run();
  return updateStocksAfterStatusChange(database, intake, existingLog.status, status);
}

export function saveIntakeValidation(database: Database, validation: IntakeValidation): Med[] {
  const medIdsBelowZero = database.transaction((transaction) =>
    writeValidation(transaction, validation),
  );
  return validation.intake.medQuantities
    .map(({ med }) => med)
    .filter(({ id }) => medIdsBelowZero.includes(id));
}
