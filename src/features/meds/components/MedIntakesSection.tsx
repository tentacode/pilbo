import { Pressable } from "react-native";
import { useTranslation } from "react-i18next";

import { Icon } from "@/design-system/components/Icon/Icon";
import { Text } from "@/design-system/components/Text/Text";
import { useThemeColors } from "@/design-system/hooks/useThemeColors";
import type { Intake } from "@/domain/intake";
import { isIntakeEnded } from "@/domain/recurrence";

import { formatMedIntakeDetails } from "@/features/meds/utils/formatters";
import { formatRecurrence } from "@/features/pillbox/utils/recurrenceFormatters";
import { SettingsSection } from "@/features/settings/components/SettingsSection";
import { formatIntakeTime } from "@/shared/i18n/formatters";
import { useLanguage } from "@/shared/i18n/hooks/useLanguage";
import { useStyles } from "./MedIntakesSection.styles";

type MedIntakesSectionProps = {
  medId: string;
  intakes: Intake[];
  today: Date;
  onOpenIntake: (intakeId: string) => void;
};

export function MedIntakesSection({ medId, intakes, today, onOpenIntake }: MedIntakesSectionProps) {
  const styles = useStyles();
  const themeColors = useThemeColors();
  const { t } = useTranslation("meds");
  const { t: translatePillbox } = useTranslation("pillbox");
  const language = useLanguage();
  if (intakes.length === 0) {
    return null;
  }
  return (
    <SettingsSection title={t("Dans le pilulier")}>
      {intakes.map((intake) => {
        const days = formatRecurrence(translatePillbox, language, intake);
        const time = formatIntakeTime(intake.time);
        const details = formatMedIntakeDetails(t, {
          intake,
          days,
          medId,
          isEnded: isIntakeEnded(intake, today),
        });
        return (
          <Pressable
            key={intake.id}
            accessibilityRole="button"
            accessibilityLabel={`${time}, ${details}`}
            accessibilityHint={t("Ouvre la prise.")}
            onPress={() => onOpenIntake(intake.id)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Text style={styles.text}>
              <Text variant="bodyBold">{time}</Text> · {details}
            </Text>
            <Icon name="chevronRight" color={themeColors.inkSecondary} />
          </Pressable>
        );
      })}
    </SettingsSection>
  );
}
