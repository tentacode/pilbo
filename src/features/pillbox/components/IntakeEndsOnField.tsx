import { Pressable, View } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button/Button";
import { Icon } from "@/design-system/components/Icon/Icon";
import { Text } from "@/design-system/components/Text/Text";
import { useRevealOnLayout } from "@/design-system/hooks/useScrollReveal";
import { useThemeColors } from "@/design-system/hooks/useThemeColors";
import { duration } from "@/design-system/tokens";
import { toLocalDate } from "@/domain/intakeLog";

import {
  formatEndsOnAccessibilityLabel,
  formatEndsOnValue,
} from "@/features/pillbox/utils/recurrenceFormatters";
import { FormGroup } from "./FormGroup";
import { FormSection } from "./FormSection";
import { useStyles } from "./IntakeEndsOnField.styles";
import { StartDatePicker } from "./StartDatePicker";
import { useLanguage } from "@/shared/i18n/hooks/useLanguage";

const entering = FadeIn.duration(duration.short).reduceMotion(ReduceMotion.System);

type IntakeEndsOnFieldProps = {
  endsOn: string | null;
  startsOn: string;
  today: Date;
  isExpanded: boolean;
  onToggle: () => void;
  onChange: (endsOn: string | null) => void;
};

export function IntakeEndsOnField({
  endsOn,
  startsOn,
  today,
  isExpanded,
  onToggle,
  onChange,
}: IntakeEndsOnFieldProps) {
  const styles = useStyles();
  const themeColors = useThemeColors();
  const { t } = useTranslation("pillbox");
  const language = useLanguage();
  const revealOnLayout = useRevealOnLayout();
  return (
    <FormSection
      label={t("Jusqu'à quand ?")}
      help={t("Utile pour un traitement court, comme un antibiotique.")}
    >
      <FormGroup>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={formatEndsOnAccessibilityLabel(t, language, endsOn, today)}
          accessibilityState={{ expanded: isExpanded }}
          onPress={onToggle}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Icon name="calendar" color={themeColors.ink} />
          <Text
            variant="bodyBold"
            tone={endsOn === null ? "secondary" : "primary"}
            style={styles.value}
          >
            {formatEndsOnValue(t, language, endsOn)}
          </Text>
          <Icon name={isExpanded ? "chevronUp" : "chevronDown"} color={themeColors.inkSecondary} />
        </Pressable>
        {isExpanded ? (
          <Animated.View entering={entering}>
            <View onLayout={revealOnLayout}>
              <StartDatePicker
                selectedDate={endsOn}
                today={toLocalDate(today)}
                minimumDate={startsOn}
                onChange={onChange}
              />
              {endsOn === null ? null : (
                <View style={styles.clearButton}>
                  <Button
                    label={t("Pas de date de fin")}
                    variant="text"
                    onPress={() => {
                      onChange(null);
                      onToggle();
                    }}
                  />
                </View>
              )}
            </View>
          </Animated.View>
        ) : null}
      </FormGroup>
    </FormSection>
  );
}
