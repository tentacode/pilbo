import { toLocalDate } from "@/domain/intakeLog";

import type { Month } from "@/features/calendar/utils/calendarTypes";
import { compareMonths, daysInMonth, monthOf } from "@/features/calendar/utils/months";

export type StartDateDay = {
  localDate: string;
  dayOfMonth: number;
  isToday: boolean;
  isSelected: boolean;
  isSelectable: boolean;
};

export function startDateDaysOf(
  month: Month,
  selectedDate: string | null,
  today: string,
  minimumDate: string = today,
): StartDateDay[] {
  return Array.from({ length: daysInMonth(month) }, (_, index) => {
    const localDate = toLocalDate(new Date(month.year, month.month, index + 1));
    return {
      localDate,
      dayOfMonth: index + 1,
      isToday: localDate === today,
      isSelected: localDate === selectedDate,
      isSelectable: localDate >= minimumDate,
    };
  });
}

export function canShowPreviousStartMonth(
  month: Month,
  selectedDate: string | null,
  minimumDate: string,
): boolean {
  const earliestDate =
    selectedDate !== null && selectedDate < minimumDate ? selectedDate : minimumDate;
  return compareMonths(month, monthOf(earliestDate)) > 0;
}

export function initialPickerDate(
  selectedDate: string | null,
  today: string,
  minimumDate: string,
): string {
  if (selectedDate !== null && selectedDate >= today) {
    return selectedDate;
  }
  return minimumDate > today ? minimumDate : today;
}
