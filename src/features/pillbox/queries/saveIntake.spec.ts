import { sql } from "drizzle-orm";

import type { Intake } from "@/domain/intake";
import type { Med } from "@/domain/med";
import { intakeLogTable, intakeMedTable, intakeTable } from "@/shared/database/schema";
import { createTestDatabase } from "@/shared/database/testDatabase";
import { countRows } from "@/shared/database/testHelpers";
import type { Database } from "@/shared/database/types";

import { findMedId } from "@/features/stocks/queries/testStocks";
import { insertIntakeLog } from "@/features/today/queries/insertIntakeLog";
import { getAllIntakes } from "./getAllIntakes";
import { getMedById } from "./getMedById";
import { getIntakeById } from "./getIntakeById";
import { type IntakeToSave, saveIntake } from "./saveIntake";

const TODAY = new Date(2026, 9, 24, 9, 0);

type IntakeVersionRecord = {
  createdOn: string;
  archivedOn: string | null;
  isArchived: number;
};

function readVersion(database: Database, intakeId: string): IntakeVersionRecord {
  return database.get<IntakeVersionRecord>(sql`
    SELECT
      ${intakeTable.createdOn} AS createdOn,
      ${intakeTable.archivedOn} AS archivedOn,
      ${intakeTable.isArchived} AS isArchived
    FROM ${intakeTable}
    WHERE ${intakeTable.id} = ${intakeId}
  `);
}

function readLogIntakeIds(database: Database): Record<string, string> {
  const records = database.all<{ expectedIntakeAt: string; intakeId: string }>(sql`
    SELECT
      ${intakeLogTable.expectedIntakeAt} AS expectedIntakeAt,
      ${intakeLogTable.intakeId} AS intakeId
    FROM ${intakeLogTable}
  `);
  return Object.fromEntries(
    records.map(({ expectedIntakeAt, intakeId }) => [expectedIntakeAt, intakeId]),
  );
}

function toIntakeToSave(intake: Intake, changes: Partial<IntakeToSave> = {}): IntakeToSave {
  return {
    id: intake.id,
    time: intake.time,
    days: intake.days,
    frequency: intake.frequency,
    interval: intake.interval,
    startsOn: intake.startsOn,
    endsOn: intake.endsOn,
    cycleOnDays: intake.cycleOnDays,
    cycleOffDays: intake.cycleOffDays,
    reminderIntervalMinutes: intake.reminderIntervalMinutes,
    sound: intake.sound,
    medQuantities: intake.medQuantities.map(({ med, quantity }) => ({ medId: med.id, quantity })),
    ...changes,
  };
}

function logMorningOn(database: Database, morning: Intake, localDate: string): void {
  insertIntakeLog(database, {
    intakeId: morning.id,
    expectedIntakeAt: `${localDate}T08:20`,
    createdAt: `${localDate}T08:25`,
    status: "taken",
  });
}

describe("saveIntake", () => {
  it("inserts a new intake with its meds, created today", () => {
    const database = createTestDatabase();
    const paracetamol = getMedById(database, findMedId(database, "Paracétamol", "500 mg")) as Med;

    const intakeId = saveIntake(
      database,
      {
        time: { hour: 7, minute: 45 },
        days: ["monday", "friday"],
        frequency: "weekly",
        interval: 2,
        startsOn: "2026-10-26",
        endsOn: null,
        cycleOnDays: null,
        cycleOffDays: null,
        reminderIntervalMinutes: 15,
        sound: "chime",
        medQuantities: [{ medId: paracetamol.id, quantity: 2 }],
      },
      TODAY,
    );

    expect(getIntakeById(database, intakeId)).toEqual({
      id: intakeId,
      time: { hour: 7, minute: 45 },
      days: ["monday", "friday"],
      frequency: "weekly",
      interval: 2,
      startsOn: "2026-10-26",
      endsOn: null,
      cycleOnDays: null,
      cycleOffDays: null,
      reminderIntervalMinutes: 15,
      sound: "chime",
      medQuantities: [{ med: paracetamol, quantity: 2 }],
    });
    expect(readVersion(database, intakeId)).toEqual({
      createdOn: "2026-10-24",
      archivedOn: null,
      isArchived: 0,
    });
    expect(countRows(database, intakeTable)).toBe(7);
  });

  it("updates an intake without past logs in place and replaces its meds", () => {
    const database = createTestDatabase();
    const [morning] = getAllIntakes(database);
    const paracetamol = getMedById(database, findMedId(database, "Paracétamol", "500 mg")) as Med;
    const linksBefore = countRows(database, intakeMedTable);
    logMorningOn(database, morning, "2026-10-24");

    const intakeId = saveIntake(
      database,
      {
        id: morning.id,
        time: { hour: 9, minute: 0 },
        days: ["sunday"],
        frequency: "monthly",
        interval: 3,
        startsOn: "2026-10-25",
        endsOn: null,
        cycleOnDays: null,
        cycleOffDays: null,
        reminderIntervalMinutes: 30,
        sound: "drop",
        medQuantities: [{ medId: paracetamol.id, quantity: 3 }],
      },
      TODAY,
    );

    expect(intakeId).toBe(morning.id);
    expect(getIntakeById(database, morning.id)).toEqual({
      id: morning.id,
      time: { hour: 9, minute: 0 },
      days: ["sunday"],
      frequency: "monthly",
      interval: 3,
      startsOn: "2026-10-25",
      endsOn: null,
      cycleOnDays: null,
      cycleOffDays: null,
      reminderIntervalMinutes: 30,
      sound: "drop",
      medQuantities: [{ med: paracetamol, quantity: 3 }],
    });
    expect(countRows(database, intakeTable)).toBe(6);
    expect(countRows(database, intakeMedTable)).toBe(
      linksBefore - morning.medQuantities.length + 1,
    );
  });

  it("creates a new version when an intake with past logs changes", () => {
    const database = createTestDatabase();
    const [morning] = getAllIntakes(database);
    logMorningOn(database, morning, "2026-10-23");
    logMorningOn(database, morning, "2026-10-24");

    const intakeId = saveIntake(
      database,
      toIntakeToSave(morning, { time: { hour: 9, minute: 0 } }),
      TODAY,
    );

    expect(intakeId).not.toBe(morning.id);
    expect(getIntakeById(database, morning.id)).toBeUndefined();
    expect(getIntakeById(database, intakeId)).toEqual({
      ...morning,
      id: intakeId,
      time: { hour: 9, minute: 0 },
    });
    expect(readVersion(database, morning.id)).toEqual({
      createdOn: "2025-11-17",
      archivedOn: "2026-10-24",
      isArchived: 1,
    });
    expect(readVersion(database, intakeId)).toEqual({
      createdOn: "2026-10-24",
      archivedOn: null,
      isArchived: 0,
    });
    expect(readLogIntakeIds(database)).toEqual({
      "2026-10-23T08:20": morning.id,
      "2026-10-24T08:20": intakeId,
    });
    expect(countRows(database, intakeTable)).toBe(7);
  });

  it.each<[string, (morning: Intake) => Partial<IntakeToSave>]>([
    ["the days", () => ({ days: ["monday"] })],
    ["the frequency", () => ({ frequency: "weekly", interval: 2 })],
    ["the interval", () => ({ frequency: "monthly", interval: 1 })],
    ["the start date", () => ({ startsOn: "2026-10-26" })],
    ["the end date", () => ({ endsOn: "2026-11-30" })],
    ["the cycle", () => ({ frequency: "cycle", cycleOnDays: 21, cycleOffDays: 7 })],
    [
      "a quantity",
      (morning) => ({ medQuantities: [{ medId: morning.medQuantities[0].med.id, quantity: 2 }] }),
    ],
  ])("creates a new version when %s change", (_change, changes) => {
    const database = createTestDatabase();
    const [morning] = getAllIntakes(database);
    logMorningOn(database, morning, "2026-10-23");

    const intakeId = saveIntake(database, toIntakeToSave(morning, changes(morning)), TODAY);

    expect(intakeId).not.toBe(morning.id);
  });

  it("updates in place when only the reminder interval changes", () => {
    const database = createTestDatabase();
    const [morning] = getAllIntakes(database);
    logMorningOn(database, morning, "2026-10-23");

    const intakeId = saveIntake(
      database,
      toIntakeToSave(morning, {
        reminderIntervalMinutes: 30,
        days: [...morning.days].reverse(),
        medQuantities: toIntakeToSave(morning).medQuantities.reverse(),
      }),
      TODAY,
    );

    expect(intakeId).toBe(morning.id);
    expect(getIntakeById(database, morning.id)?.reminderIntervalMinutes).toBe(30);
    expect(countRows(database, intakeTable)).toBe(6);
  });

  it("updates in place when only the sound changes", () => {
    const database = createTestDatabase();
    const [morning] = getAllIntakes(database);
    logMorningOn(database, morning, "2026-10-23");

    const intakeId = saveIntake(database, toIntakeToSave(morning, { sound: "shire" }), TODAY);

    expect(intakeId).toBe(morning.id);
    expect(getIntakeById(database, morning.id)?.sound).toBe("shire");
    expect(countRows(database, intakeTable)).toBe(6);
  });

  it("saves the end date and the cycle", () => {
    const database = createTestDatabase();
    const [morning] = getAllIntakes(database);

    saveIntake(
      database,
      toIntakeToSave(morning, {
        frequency: "cycle",
        cycleOnDays: 20,
        cycleOffDays: 5,
        endsOn: "2026-12-31",
      }),
      TODAY,
    );

    expect(getIntakeById(database, morning.id)).toEqual({
      ...morning,
      frequency: "cycle",
      cycleOnDays: 20,
      cycleOffDays: 5,
      endsOn: "2026-12-31",
    });
  });

  it("relaunches an ended intake from today, even without history", () => {
    const database = createTestDatabase();
    const [morning] = getAllIntakes(database);
    const endedIntakeId = saveIntake(
      database,
      toIntakeToSave(morning, { endsOn: "2026-10-20" }),
      TODAY,
    );
    const ended = getIntakeById(database, endedIntakeId) as Intake;

    const intakeId = saveIntake(database, toIntakeToSave(ended, { endsOn: null }), TODAY);

    expect(intakeId).not.toBe(endedIntakeId);
    expect(getIntakeById(database, intakeId)).toMatchObject({
      startsOn: "2026-10-24",
      endsOn: null,
    });
    expect(readVersion(database, intakeId).createdOn).toBe("2026-10-24");
    expect(readVersion(database, endedIntakeId)).toMatchObject({
      archivedOn: "2026-10-24",
      isArchived: 1,
    });
  });

  it("updates an ended intake in place when it stays ended", () => {
    const database = createTestDatabase();
    const [morning] = getAllIntakes(database);
    const endedIntakeId = saveIntake(
      database,
      toIntakeToSave(morning, { endsOn: "2026-10-20" }),
      TODAY,
    );
    const ended = getIntakeById(database, endedIntakeId) as Intake;

    const intakeId = saveIntake(database, toIntakeToSave(ended, { sound: "shire" }), TODAY);

    expect(intakeId).toBe(endedIntakeId);
  });
});
