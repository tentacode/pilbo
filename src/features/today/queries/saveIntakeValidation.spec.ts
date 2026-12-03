import type { IntakeLogStatus } from "@/domain/intakeLog";
import { fromLocalDate, fromLocalDateTime } from "@/domain/intakeLog";
import { createTestDatabase } from "@/shared/database/testDatabase";

import { getStockByMedId } from "@/features/stocks/queries/getStockByMedId";
import { saveStock } from "@/features/stocks/queries/saveStock";
import { getIntakeLogsOfDay } from "./getIntakeLogsOfDay";
import { getIntakesOfDay } from "./getIntakesOfDay";
import { saveIntakeValidation } from "./saveIntakeValidation";

const LOCAL_DATE = "2026-10-14";
const INITIAL_STOCK = 20;

function setup() {
  const database = createTestDatabase();
  const intake = getIntakesOfDay(database, fromLocalDate(LOCAL_DATE))[0];
  const { med, quantity } = intake.medQuantities[0];
  saveStock(database, { medId: med.id, quantity: INITIAL_STOCK, boxSize: 30, lowStockDays: 7 });

  function validate(status: IntakeLogStatus, time: string) {
    return saveIntakeValidation(database, {
      intake,
      status,
      intakeDay: fromLocalDate(LOCAL_DATE),
      now: fromLocalDateTime(`${LOCAL_DATE}T${time}`),
    });
  }

  function intakeLogs() {
    return getIntakeLogsOfDay(database, LOCAL_DATE).filter(
      ({ intakeId }) => intakeId === intake.id,
    );
  }

  function stock() {
    return getStockByMedId(database, med.id)?.stock.quantity;
  }

  return { validate, intakeLogs, stock, quantity };
}

describe("saveIntakeValidation", () => {
  it("logs the intake and takes the pills", () => {
    const { validate, intakeLogs, stock, quantity } = setup();

    validate("taken", "09:00");

    expect(intakeLogs()).toEqual([
      expect.objectContaining({ status: "taken", createdAt: `${LOCAL_DATE}T09:00` }),
    ]);
    expect(stock()).toBe(INITIAL_STOCK - quantity);
  });

  it("keeps the existing log when the intake is validated again with the same status", () => {
    const { validate, intakeLogs, stock, quantity } = setup();
    validate("taken", "09:00");

    validate("taken", "10:00");

    expect(intakeLogs()).toEqual([
      expect.objectContaining({ status: "taken", createdAt: `${LOCAL_DATE}T09:00` }),
    ]);
    expect(stock()).toBe(INITIAL_STOCK - quantity);
  });

  it("overwrites the existing log with the new status and takes the pills", () => {
    const { validate, intakeLogs, stock, quantity } = setup();
    validate("skipped", "09:00");

    validate("taken", "10:00");

    expect(intakeLogs()).toEqual([
      expect.objectContaining({ status: "taken", createdAt: `${LOCAL_DATE}T10:00` }),
    ]);
    expect(stock()).toBe(INITIAL_STOCK - quantity);
  });

  it("gives the pills back when a taken intake is overwritten as missed", () => {
    const { validate, intakeLogs, stock } = setup();
    validate("taken", "09:00");

    validate("missed", "10:00");

    expect(intakeLogs()).toEqual([expect.objectContaining({ status: "missed" })]);
    expect(stock()).toBe(INITIAL_STOCK);
  });
});
