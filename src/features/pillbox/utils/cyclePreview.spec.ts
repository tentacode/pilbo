import { type IntakeRecurrence, WEEKDAYS } from "@/domain/intake";
import { toLocalDate } from "@/domain/intakeLog";

import { cyclePreviewOf } from "./cyclePreview";

const cycle: IntakeRecurrence = {
  frequency: "cycle",
  interval: 1,
  startsOn: "2026-11-02",
  endsOn: null,
  cycleOnDays: 3,
  cycleOffDays: 2,
  days: [...WEEKDAYS],
};

function periodsOf(recurrence: IntakeRecurrence, today: Date): string[] {
  return cyclePreviewOf(recurrence, today).map(
    ({ isOn, start, end }) => `${isOn ? "on" : "off"} ${toLocalDate(start)} ${toLocalDate(end)}`,
  );
}

describe("cyclePreviewOf", () => {
  it("lists the next four periods from the start date", () => {
    expect(periodsOf(cycle, new Date(2026, 10, 1))).toEqual([
      "on 2026-11-02 2026-11-04",
      "off 2026-11-05 2026-11-06",
      "on 2026-11-07 2026-11-09",
      "off 2026-11-10 2026-11-11",
    ]);
  });

  it("starts with the rest of the current period", () => {
    expect(periodsOf(cycle, new Date(2026, 10, 6))[0]).toBe("off 2026-11-06 2026-11-06");
  });

  it("stops at the end date", () => {
    expect(periodsOf({ ...cycle, endsOn: "2026-11-08" }, new Date(2026, 10, 1))).toEqual([
      "on 2026-11-02 2026-11-04",
      "off 2026-11-05 2026-11-06",
      "on 2026-11-07 2026-11-08",
    ]);
  });
});
