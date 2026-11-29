import { useState } from "react";
import { View } from "react-native";

import { CalendarMonthHeader } from "@/features/calendar/components/CalendarMonthHeader";
import { CalendarWeekdays } from "@/features/calendar/components/CalendarWeekdays";
import { toCalendarWeeks } from "@/features/calendar/utils/monthGrid";
import { monthOf } from "@/features/calendar/utils/months";
import {
  canShowPreviousStartMonth,
  initialPickerDate,
  startDateDaysOf,
} from "@/features/pillbox/utils/startDatePicker";
import { StartDateCell } from "./StartDateCell";
import { useStyles } from "./StartDatePicker.styles";

type StartDatePickerProps = {
  selectedDate: string | null;
  today: string;
  minimumDate?: string;
  onChange: (localDate: string) => void;
};

export function StartDatePicker({
  selectedDate,
  today,
  minimumDate = today,
  onChange,
}: StartDatePickerProps) {
  const styles = useStyles();
  const [month, setMonth] = useState(() =>
    monthOf(initialPickerDate(selectedDate, today, minimumDate)),
  );
  const weeks = toCalendarWeeks(startDateDaysOf(month, selectedDate, today, minimumDate));

  return (
    <View style={styles.picker}>
      <CalendarMonthHeader
        month={month}
        canShowPreviousMonth={canShowPreviousStartMonth(month, selectedDate, minimumDate)}
        canShowNextMonth
        onShowMonth={setMonth}
      />
      <CalendarWeekdays />
      <View style={styles.grid}>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={styles.week}>
            {week.map((day, dayIndex) => (
              <View key={day?.localDate ?? `blank-${dayIndex}`} style={styles.slot}>
                {day ? <StartDateCell day={day} onPress={onChange} /> : null}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
