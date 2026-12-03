import { sql } from "drizzle-orm";

import { type Intake, intakeDateOn } from "@/domain/intake";
import {
  fromLocalDate,
  type IntakeLog,
  type IntakeLogStatus,
  toLocalDateTime,
} from "@/domain/intakeLog";
import { intakeLogTable } from "@/shared/database/schema";
import type { Database } from "@/shared/database/types";

import { decreaseStocks } from "@/features/stocks/queries/decreaseStocks";
import { increaseStock } from "@/features/stocks/queries/increaseStock";
import { getIntakeLogsOfDay } from "./getIntakeLogsOfDay";
import { insertIntakeLog } from "./insertIntakeLog";

export type EditedIntakeStatus = IntakeLogStatus | "none";

export type IntakeLogChange = {
  intake: Intake;
  localDate: string;
  previousLog?: IntakeLog;
  status: EditedIntakeStatus;
  takenTime: Intake["time"];
};

function createdAtOf({ intake, localDate, previousLog, status, takenTime }: IntakeLogChange) {
  const day = fromLocalDate(localDate);
  if (status === "taken") {
    return toLocalDateTime(intakeDateOn(day, takenTime));
  }
  return previousLog?.createdAt ?? toLocalDateTime(intakeDateOn(day, intake.time));
}

function writeLog(database: Database, change: IntakeLogChange): void {
  const { intake, localDate, previousLog, status } = change;
  if (status === "none") {
    if (previousLog !== undefined) {
      database
        .delete(intakeLogTable)
        .where(sql`${intakeLogTable.id} = ${previousLog.id}`)
        .run();
    }
    return;
  }
  const createdAt = createdAtOf(change);
  if (previousLog === undefined) {
    insertIntakeLog(database, {
      intakeId: intake.id,
      status,
      expectedIntakeAt: toLocalDateTime(intakeDateOn(fromLocalDate(localDate), intake.time)),
      createdAt,
    });
    return;
  }
  database
    .update(intakeLogTable)
    .set({ status, createdAt })
    .where(sql`${intakeLogTable.id} = ${previousLog.id}`)
    .run();
}

function giveStocksBack(database: Database, intake: Intake): void {
  for (const { med, quantity } of intake.medQuantities) {
    increaseStock(database, med.id, quantity);
  }
}

export function updateStocksAfterStatusChange(
  database: Database,
  intake: Intake,
  previousStatus: EditedIntakeStatus,
  status: EditedIntakeStatus,
): string[] {
  const wasTaken = previousStatus === "taken";
  const isTaken = status === "taken";
  if (wasTaken && !isTaken) {
    giveStocksBack(database, intake);
  } else if (!wasTaken && isTaken) {
    return decreaseStocks(
      database,
      intake.medQuantities.map(({ med, quantity }) => ({ medId: med.id, quantity })),
    );
  }
  return [];
}

function removeDuplicateLogs(
  database: Database,
  { intake, localDate, previousLog }: IntakeLogChange,
): void {
  const duplicateLogs = getIntakeLogsOfDay(database, localDate).filter(
    ({ id, intakeId }) => intakeId === intake.id && id !== previousLog?.id,
  );
  for (const duplicateLog of duplicateLogs) {
    if (duplicateLog.status === "taken") {
      giveStocksBack(database, intake);
    }
    database
      .delete(intakeLogTable)
      .where(sql`${intakeLogTable.id} = ${duplicateLog.id}`)
      .run();
  }
}

export function saveIntakeLogChange(database: Database, change: IntakeLogChange): void {
  database.transaction((transaction) => {
    removeDuplicateLogs(transaction, change);
    writeLog(transaction, change);
    updateStocksAfterStatusChange(
      transaction,
      change.intake,
      change.previousLog?.status ?? "none",
      change.status,
    );
  });
}
