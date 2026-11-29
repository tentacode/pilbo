import { createIntake } from "@/features/today/utils/testIntakes";

import { createIntakeDraft, type IntakeDraft } from "./intakeDraft";
import { validateIntakeDraft } from "./validators";

function validDraft(): IntakeDraft {
  return createIntakeDraft(10, "beep", "2026-11-20", createIntake(8, 0));
}

function draftWithQuantity(quantity: number): IntakeDraft {
  const draft = validDraft();
  return { ...draft, medQuantities: [{ ...draft.medQuantities[0], quantity }] };
}

describe("validateIntakeDraft", () => {
  it("accepts a draft with a med and every day", () => {
    expect(validateIntakeDraft(validDraft())).toBeNull();
  });

  it("requires at least one med", () => {
    expect(validateIntakeDraft(createIntakeDraft(10, "beep", "2026-11-20"))).toBe("missingMed");
  });

  it.each(["daily", "weekly"] as const)(
    "requires at least one day in %s frequency",
    (frequency) => {
      expect(
        validateIntakeDraft({ ...validDraft(), rhythm: "someDays", frequency, days: [] }),
      ).toBe("missingDay");
    },
  );

  it.each(["monthly", "cycle"] as const)(
    "ignores the selected days in %s frequency",
    (frequency) => {
      expect(
        validateIntakeDraft({ ...validDraft(), rhythm: frequency, frequency, days: [] }),
      ).toBeNull();
    },
  );

  it("requires an end date on or after the start date", () => {
    const draft = { ...validDraft(), startsOn: "2026-11-20" };

    expect(validateIntakeDraft({ ...draft, endsOn: "2026-11-20" })).toBeNull();
    expect(validateIntakeDraft({ ...draft, endsOn: "2026-11-19" })).toBe("endsBeforeStart");
  });

  it.each([1, 10])("accepts a quantity of %i", (quantity) => {
    expect(validateIntakeDraft(draftWithQuantity(quantity))).toBeNull();
  });

  it.each([0, 11, 1.5])("rejects a quantity of %s", (quantity) => {
    expect(validateIntakeDraft(draftWithQuantity(quantity))).toBe("invalidQuantity");
  });
});
