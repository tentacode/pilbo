import {
  DEFAULT_CYCLE_OFF_DAYS,
  DEFAULT_CYCLE_ON_DAYS,
  type IntakeRecurrence,
  weekdayOf,
} from "./intake";
import { addDays, fromLocalDate, toLocalDate } from "./intakeLog";

const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;
const MILLISECONDS_PER_DAY = 86_400_000;
const MAXIMUM_DAYS_PER_MONTH = 31;
const MINIMUM_SEARCH_LIMIT_DAYS = 400;

function calendarDayNumber(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MILLISECONDS_PER_DAY;
}

export function mondayOf(date: Date): Date {
  return addDays(date, -((date.getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK));
}

function weeksBetween(start: Date, date: Date): number {
  return Math.round(
    (calendarDayNumber(mondayOf(date)) - calendarDayNumber(mondayOf(start))) / DAYS_PER_WEEK,
  );
}

function monthsBetween(start: Date, date: Date): number {
  return (
    (date.getFullYear() - start.getFullYear()) * MONTHS_PER_YEAR +
    date.getMonth() -
    start.getMonth()
  );
}

function daysInMonthOf(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

export function isActiveWeek({ interval, startsOn }: IntakeRecurrence, date: Date): boolean {
  return weeksBetween(fromLocalDate(startsOn), date) % interval === 0;
}

export function monthlyDayOf(startsOn: string, date: Date): number {
  return Math.min(fromLocalDate(startsOn).getDate(), daysInMonthOf(date));
}

export function cycleDaysOf({ cycleOnDays, cycleOffDays }: IntakeRecurrence): {
  onDays: number;
  offDays: number;
} {
  return {
    onDays: cycleOnDays ?? DEFAULT_CYCLE_ON_DAYS,
    offDays: cycleOffDays ?? DEFAULT_CYCLE_OFF_DAYS,
  };
}

export function isCycleOnDay(recurrence: IntakeRecurrence, date: Date): boolean {
  const { onDays, offDays } = cycleDaysOf(recurrence);
  const elapsedDays =
    calendarDayNumber(date) - calendarDayNumber(fromLocalDate(recurrence.startsOn));
  return elapsedDays % (onDays + offDays) < onDays;
}

export function hasDueDays({ frequency, days }: IntakeRecurrence): boolean {
  return frequency === "monthly" || frequency === "cycle" || days.length > 0;
}

export function isIntakeEnded({ endsOn }: IntakeRecurrence, today: Date): boolean {
  return endsOn !== null && endsOn < toLocalDate(today);
}

export function isIntakeDueOn(recurrence: IntakeRecurrence, date: Date): boolean {
  const { frequency, interval, startsOn, endsOn, days } = recurrence;
  const localDate = toLocalDate(date);
  if (localDate < startsOn || (endsOn !== null && localDate > endsOn)) {
    return false;
  }
  switch (frequency) {
    case "daily":
      return days.includes(weekdayOf(date));
    case "weekly":
      return isActiveWeek(recurrence, date) && days.includes(weekdayOf(date));
    case "monthly":
      return (
        monthsBetween(fromLocalDate(startsOn), date) % interval === 0 &&
        date.getDate() === monthlyDayOf(startsOn, date)
      );
    case "cycle":
      return isCycleOnDay(recurrence, date);
  }
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function periodDaysOf(recurrence: IntakeRecurrence): number {
  const { frequency, interval } = recurrence;
  switch (frequency) {
    case "daily":
      return DAYS_PER_WEEK;
    case "weekly":
      return DAYS_PER_WEEK * interval;
    case "monthly":
      return MAXIMUM_DAYS_PER_MONTH * interval;
    case "cycle": {
      const { onDays, offDays } = cycleDaysOf(recurrence);
      return onDays + offDays;
    }
  }
}

function searchLimitDaysOf(recurrence: IntakeRecurrence, count: number): number {
  return Math.max(MINIMUM_SEARCH_LIMIT_DAYS, periodDaysOf(recurrence) * (count + 1));
}

export function nextDueDates(recurrence: IntakeRecurrence, from: Date, count: number): Date[] {
  const dueDates: Date[] = [];
  const startsOn = fromLocalDate(recurrence.startsOn);
  let day = startOfDay(from < startsOn ? startsOn : from);
  const searchLimitDays = searchLimitDaysOf(recurrence, count);
  const endsOn = recurrence.endsOn === null ? null : fromLocalDate(recurrence.endsOn);
  for (
    let index = 0;
    index < searchLimitDays && dueDates.length < count && (endsOn === null || day <= endsOn);
    index++
  ) {
    if (isIntakeDueOn(recurrence, day)) {
      dueDates.push(day);
    }
    day = addDays(day, 1);
  }
  return dueDates;
}

export function nextDueDate(
  recurrence: IntakeRecurrence,
  from: Date,
  isHandledToday: boolean,
): Date | null {
  const searchFrom = isHandledToday ? addDays(startOfDay(from), 1) : from;
  return nextDueDates(recurrence, searchFrom, 1)[0] ?? null;
}
