import { Pressable, View } from "react-native";

import { Icon } from "@/design-system/components/Icon/Icon";
import { Text } from "@/design-system/components/Text/Text";
import { useThemeColors } from "@/design-system/hooks/useThemeColors";
import { playPressHaptic } from "@/design-system/utils/playPressHaptic";
import { type Weekday, WEEKDAYS } from "@/domain/intake";

import { formatDayName } from "@/features/pillbox/utils/formatters";
import { FormGroup } from "./FormGroup";
import { useStyles } from "./WeekdayChecklist.styles";
import { useLanguage } from "@/shared/i18n/hooks/useLanguage";

type WeekdayChecklistProps = {
  selectedDays: Weekday[];
  onDayPress: (day: Weekday) => void;
};

export function WeekdayChecklist({ selectedDays, onDayPress }: WeekdayChecklistProps) {
  const styles = useStyles();
  const themeColors = useThemeColors();
  const language = useLanguage();
  return (
    <FormGroup>
      {WEEKDAYS.map((day, index) => {
        const isSelected = selectedDays.includes(day);
        const dayName = formatDayName(day, language);
        return (
          <Pressable
            key={day}
            accessibilityRole="checkbox"
            accessibilityLabel={dayName}
            accessibilityState={{ checked: isSelected }}
            onPressIn={playPressHaptic}
            onPress={() => onDayPress(day)}
            style={({ pressed }) => [
              styles.row,
              index > 0 && styles.topBorder,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.check}>
              {isSelected ? <Icon name="check" color={themeColors.ink} /> : null}
            </View>
            <Text variant={isSelected ? "bodyBold" : "body"} style={styles.dayName}>
              {dayName}
            </Text>
          </Pressable>
        );
      })}
    </FormGroup>
  );
}
