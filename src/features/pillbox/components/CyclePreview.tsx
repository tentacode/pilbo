import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { Text } from "@/design-system/components/Text/Text";
import { toLocalDate } from "@/domain/intakeLog";

import type { CyclePeriod } from "@/features/pillbox/utils/cyclePreview";
import {
  formatCyclePreviewAccessibilityLabel,
  formatDateRange,
} from "@/features/pillbox/utils/recurrenceFormatters";
import { FormGroup } from "./FormGroup";
import { useStyles } from "./CyclePreview.styles";
import { useLanguage } from "@/shared/i18n/hooks/useLanguage";

type CyclePreviewProps = {
  periods: CyclePeriod[];
};

export function CyclePreview({ periods }: CyclePreviewProps) {
  const styles = useStyles();
  const { t } = useTranslation("pillbox");
  const language = useLanguage();
  return (
    <View
      accessible
      accessibilityLabel={formatCyclePreviewAccessibilityLabel(t, language, periods)}
    >
      <FormGroup>
        {periods.map((period, index) => (
          <View
            key={toLocalDate(period.start)}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.row, index > 0 && styles.separatedRow, !period.isOn && styles.pausedRow]}
          >
            <Text
              variant={period.isOn ? "bodyBold" : "body"}
              tone={period.isOn ? "primary" : "secondary"}
            >
              {period.isOn ? t("Prise") : t("Pause")}
            </Text>
            <Text tone="secondary" style={styles.dates}>
              {formatDateRange(period.start, period.end, language)}
            </Text>
          </View>
        ))}
      </FormGroup>
    </View>
  );
}
