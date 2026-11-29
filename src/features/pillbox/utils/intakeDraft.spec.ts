import { WEEKDAYS } from "@/domain/intake";
import type { Med, MedQuantity } from "@/domain/med";

import { createIntake } from "@/features/today/utils/testIntakes";

import {
  addDraftMed,
  createIntakeDraft,
  draftSignature,
  replaceDraftMed,
  type IntakeDraft,
  toIntakeToSave,
  toggleDay,
  withRhythm,
} from "./intakeDraft";

const TODAY = "2026-11-20";

function createMed(name: string, strength: string): Med {
  return {
    id: `${name}-${strength}`,
    name,
    strength,
    detail: "",
    design: { shape: "oval", colors: ["#FFFFFF", "#FFFFFF"], size: "medium" },
  };
}

function labels(medQuantities: MedQuantity[]): string[] {
  return medQuantities.map(({ med }) => `${med.name} ${med.strength}`);
}

describe("createIntakeDraft", () => {
  it("creates a new intake at 08:00, every day, with the default reminder interval and sound", () => {
    expect(createIntakeDraft(15, "chime", TODAY)).toEqual({
      time: { hour: 8, minute: 0 },
      rhythm: "everyDay",
      frequency: "daily",
      interval: 1,
      startsOn: TODAY,
      endsOn: null,
      cycleOnDays: null,
      cycleOffDays: null,
      days: [...WEEKDAYS],
      reminderIntervalMinutes: 15,
      sound: "chime",
      medQuantities: [],
    });
  });

  it("starts from an existing intake, keeping its reminder interval and sound", () => {
    const intake = { ...createIntake(20, 30), days: ["monday" as const], sound: "drop" as const };

    expect(createIntakeDraft(30, "chime", TODAY, intake)).toEqual({
      intakeId: intake.id,
      time: { hour: 20, minute: 30 },
      rhythm: "someDays",
      frequency: "daily",
      interval: 1,
      startsOn: "2026-01-01",
      endsOn: null,
      cycleOnDays: null,
      cycleOffDays: null,
      days: ["monday"],
      reminderIntervalMinutes: 10,
      sound: "drop",
      medQuantities: intake.medQuantities,
    });
  });

  it("sorts the meds of an existing intake", () => {
    const intake = {
      ...createIntake(8, 0),
      medQuantities: [
        { med: createMed("Lithium", "250 mg"), quantity: 1 },
        { med: createMed("Lamictal", "50 mg"), quantity: 1 },
        { med: createMed("Lamictal", "100 mg"), quantity: 1 },
      ],
    };

    expect(labels(createIntakeDraft(10, "beep", TODAY, intake).medQuantities)).toEqual([
      "Lamictal 50 mg",
      "Lamictal 100 mg",
      "Lithium 250 mg",
    ]);
  });
});

describe("addDraftMed", () => {
  it("inserts the med at its sorted place", () => {
    const medQuantities = [
      { med: createMed("Lamictal", "100 mg"), quantity: 1 },
      { med: createMed("Lithium", "250 mg"), quantity: 1 },
    ];

    expect(labels(addDraftMed(medQuantities, createMed("Lamictal", "50 mg"), 2))).toEqual([
      "Lamictal 50 mg",
      "Lamictal 100 mg",
      "Lithium 250 mg",
    ]);
  });
});

describe("replaceDraftMed", () => {
  it("sorts the meds again after a rename", () => {
    const lamictal = createMed("Lamictal", "50 mg");
    const medQuantities = [
      { med: lamictal, quantity: 1 },
      { med: createMed("Lithium", "250 mg"), quantity: 1 },
    ];

    expect(labels(replaceDraftMed(medQuantities, { ...lamictal, name: "Quviviq" }))).toEqual([
      "Lithium 250 mg",
      "Quviviq 50 mg",
    ]);
  });
});

describe("toggleDay", () => {
  it("adds a day in the week order", () => {
    expect(toggleDay(["monday", "friday"], "wednesday")).toEqual(["monday", "wednesday", "friday"]);
  });

  it("removes a selected day", () => {
    expect(toggleDay(["monday", "friday"], "monday")).toEqual(["friday"]);
  });
});

describe("withRhythm", () => {
  const draft = createIntakeDraft(10, "beep", TODAY);

  it("changes nothing when the rhythm stays the same", () => {
    expect(withRhythm(draft, "everyDay", TODAY, TODAY)).toEqual({});
  });

  it("picks some days of the week, starting with every day", () => {
    expect(withRhythm(draft, "someDays", TODAY, TODAY)).toEqual({
      rhythm: "someDays",
      frequency: "daily",
      interval: 1,
      cycleOnDays: null,
      cycleOffDays: null,
      startsOn: TODAY,
    });
  });

  it("uses one week out of two by default", () => {
    expect(withRhythm(draft, "weekly", TODAY, TODAY)).toMatchObject({
      rhythm: "weekly",
      frequency: "weekly",
      interval: 2,
    });
  });

  it("uses every month by default", () => {
    expect(withRhythm(draft, "monthly", TODAY, TODAY)).toMatchObject({
      rhythm: "monthly",
      frequency: "monthly",
      interval: 1,
    });
  });

  it("uses 21 days on and 7 days off for a new cycle", () => {
    expect(withRhythm(draft, "cycle", TODAY, TODAY)).toMatchObject({
      rhythm: "cycle",
      frequency: "cycle",
      interval: 1,
      cycleOnDays: 21,
      cycleOffDays: 7,
    });
  });

  it("clears the cycle when leaving it", () => {
    const cycle: IntakeDraft = {
      ...draft,
      rhythm: "cycle",
      frequency: "cycle",
      cycleOnDays: 20,
      cycleOffDays: 5,
    };

    expect(withRhythm(cycle, "weekly", TODAY, TODAY)).toMatchObject({
      cycleOnDays: null,
      cycleOffDays: null,
    });
  });

  it("goes back to every day, keeping the end date", () => {
    const weekly: IntakeDraft = {
      ...draft,
      rhythm: "weekly",
      frequency: "weekly",
      interval: 2,
      days: ["monday"],
      endsOn: "2026-12-31",
    };

    expect(withRhythm(weekly, "everyDay", "2026-01-01", TODAY)).toEqual({
      rhythm: "everyDay",
      frequency: "daily",
      interval: 1,
      startsOn: "2026-01-01",
      endsOn: "2026-12-31",
      cycleOnDays: null,
      cycleOffDays: null,
      days: [...WEEKDAYS],
    });
  });

  it("selects every day when leaving a monthly intake without day", () => {
    const monthly: IntakeDraft = { ...draft, rhythm: "monthly", frequency: "monthly", days: [] };

    expect(withRhythm(monthly, "weekly", TODAY, TODAY)).toMatchObject({ days: [...WEEKDAYS] });
  });
});

describe("draftSignature", () => {
  it("changes with the recurrence", () => {
    const draft = createIntakeDraft(10, "beep", TODAY);

    expect(draftSignature({ ...draft, frequency: "weekly", interval: 2 })).not.toBe(
      draftSignature(draft),
    );
    expect(draftSignature({ ...draft, startsOn: "2026-12-01" })).not.toBe(draftSignature(draft));
    expect(draftSignature({ ...draft, endsOn: "2026-12-31" })).not.toBe(draftSignature(draft));
    expect(draftSignature({ ...draft, cycleOnDays: 20 })).not.toBe(draftSignature(draft));
  });

  it("changes with the quantities", () => {
    const draft = createIntakeDraft(10, "beep", TODAY, createIntake(8, 0));
    const changed = { ...draft, medQuantities: [{ ...draft.medQuantities[0], quantity: 2 }] };

    expect(draftSignature(changed)).not.toBe(draftSignature(draft));
  });

  it("changes with the sound", () => {
    const draft = createIntakeDraft(10, "beep", TODAY, createIntake(8, 0));

    expect(draftSignature({ ...draft, sound: "shire" })).not.toBe(draftSignature(draft));
  });
});

describe("toIntakeToSave", () => {
  it("saves the recurrence", () => {
    const draft: IntakeDraft = {
      ...createIntakeDraft(10, "beep", TODAY, createIntake(8, 0)),
      rhythm: "weekly",
      frequency: "weekly",
      interval: 2,
      startsOn: "2026-11-23",
      days: ["monday"],
    };

    expect(toIntakeToSave(draft)).toEqual(
      expect.objectContaining({
        frequency: "weekly",
        interval: 2,
        startsOn: "2026-11-23",
        days: ["monday"],
      }),
    );
  });

  it("keeps the med identifiers and quantities", () => {
    const draft = createIntakeDraft(10, "beep", TODAY, createIntake(8, 0));

    expect(toIntakeToSave(draft).medQuantities).toEqual([{ medId: "med-8-0", quantity: 1 }]);
  });

  it("keeps the sound", () => {
    const draft = createIntakeDraft(10, "beep", TODAY, createIntake(8, 0));

    expect(toIntakeToSave({ ...draft, sound: "vibration" }).sound).toBe("vibration");
  });
});
