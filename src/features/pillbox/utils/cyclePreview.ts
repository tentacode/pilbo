import type { IntakeRecurrence } from "@/domain/intake";
import { addDays, fromLocalDate, toLocalDate } from "@/domain/intakeLog";
import { cycleDaysOf, isCycleOnDay } from "@/domain/recurrence";

export const PREVIEW_PERIOD_COUNT = 4;

export type CyclePeriod = {
  isOn: boolean;
  start: Date;
  end: Date;
};

export function cyclePreviewOf(recurrence: IntakeRecurrence, today: Date): CyclePeriod[] {
  const localToday = toLocalDate(today);
  const firstDay = fromLocalDate(
    recurrence.startsOn > localToday ? recurrence.startsOn : localToday,
  );
  const { onDays, offDays } = cycleDaysOf(recurrence);
  const searchLimitDays = (onDays + offDays) * PREVIEW_PERIOD_COUNT;
  const endsOn = recurrence.endsOn === null ? null : fromLocalDate(recurrence.endsOn);
  const periods: CyclePeriod[] = [];
  for (let index = 0; index < searchLimitDays; index++) {
    const day = addDays(firstDay, index);
    if (endsOn !== null && day > endsOn) {
      break;
    }
    const isOn = isCycleOnDay(recurrence, day);
    const current = periods.at(-1);
    if (current !== undefined && current.isOn === isOn) {
      current.end = day;
    } else if (periods.length < PREVIEW_PERIOD_COUNT) {
      periods.push({ isOn, start: day, end: day });
    } else {
      break;
    }
  }
  return periods;
}
