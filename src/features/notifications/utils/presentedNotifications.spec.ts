import { triagePresentedNotifications } from "./presentedNotifications";

const PENDING_INTAKE = { intakeId: "intake-1", intakeDay: "2026-10-14" };

function presented(identifier: string, data: Record<string, unknown>) {
  return { request: { identifier, content: { data } } };
}

describe("triagePresentedNotifications", () => {
  it("keeps the reminders of the intakes still pending today", () => {
    expect(
      triagePresentedNotifications(
        [
          presented("reminder-intake-1-2026-10-14T08:00", PENDING_INTAKE),
          presented("reminder-intake-1-2026-10-14T08:10", PENDING_INTAKE),
        ],
        [PENDING_INTAKE],
      ),
    ).toEqual({ staleIdentifiers: [], displayedIntakeCount: 1 });
  });

  it("dismisses the reminders of handled intakes, of other days and the other notifications", () => {
    expect(
      triagePresentedNotifications(
        [
          presented("reminder-intake-1-2026-10-14T08:00", PENDING_INTAKE),
          presented("reminder-intake-2-2026-10-14T08:05", {
            intakeId: "intake-2",
            intakeDay: "2026-10-14",
          }),
          presented("reminder-intake-1-2026-10-13T08:00", {
            intakeId: "intake-1",
            intakeDay: "2026-10-13",
          }),
          presented("low-stock-med-1", {}),
        ],
        [PENDING_INTAKE],
      ),
    ).toEqual({
      staleIdentifiers: [
        "reminder-intake-2-2026-10-14T08:05",
        "reminder-intake-1-2026-10-13T08:00",
        "low-stock-med-1",
      ],
      displayedIntakeCount: 1,
    });
  });
});
