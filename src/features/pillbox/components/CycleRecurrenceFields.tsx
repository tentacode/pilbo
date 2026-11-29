import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { Stepper } from "@/design-system/components/Stepper/Stepper";
import { type IntakeRecurrence, MAXIMUM_CYCLE_DAYS, MINIMUM_CYCLE_DAYS } from "@/domain/intake";
import { cycleDaysOf } from "@/domain/recurrence";

import { cyclePreviewOf } from "@/features/pillbox/utils/cyclePreview";
import { formatCycleDayCount } from "@/features/pillbox/utils/recurrenceFormatters";
import { SettingsRow } from "@/features/settings/components/SettingsRow";
import { CyclePreview } from "./CyclePreview";
import { useStyles } from "./CycleRecurrenceFields.styles";
import { FormGroup } from "./FormGroup";
import { FormSection } from "./FormSection";
import { StartsOnField } from "./StartsOnField";

type CycleRecurrenceFieldsProps = {
  recurrence: IntakeRecurrence;
  today: Date;
  onOnDaysChange: (onDays: number) => void;
  onOffDaysChange: (offDays: number) => void;
  onStartsOnChange: (startsOn: string) => void;
};

export function CycleRecurrenceFields({
  recurrence,
  today,
  onOnDaysChange,
  onOffDaysChange,
  onStartsOnChange,
}: CycleRecurrenceFieldsProps) {
  const styles = useStyles();
  const { t } = useTranslation("pillbox");
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(false);
  const { onDays, offDays } = cycleDaysOf(recurrence);

  return (
    <>
      <FormSection label={t("Durée du cycle")}>
        <FormGroup>
          <SettingsRow label={t("Jours de prise")}>
            <Stepper
              value={onDays}
              min={MINIMUM_CYCLE_DAYS}
              max={MAXIMUM_CYCLE_DAYS}
              onChange={onOnDaysChange}
              formatValue={(days) => formatCycleDayCount(t, days)}
              labels={{
                value: t("Jours de prise"),
                decrement: t("Un jour de prise de moins"),
                increment: t("Un jour de prise de plus"),
              }}
            />
          </SettingsRow>
          <View style={styles.separator} />
          <SettingsRow label={t("Jours de pause")}>
            <Stepper
              value={offDays}
              min={MINIMUM_CYCLE_DAYS}
              max={MAXIMUM_CYCLE_DAYS}
              onChange={onOffDaysChange}
              formatValue={(days) => formatCycleDayCount(t, days)}
              labels={{
                value: t("Jours de pause"),
                decrement: t("Un jour de pause de moins"),
                increment: t("Un jour de pause de plus"),
              }}
            />
          </SettingsRow>
        </FormGroup>
      </FormSection>
      <StartsOnField
        help={t("Le cycle commence ce jour-là par les jours de prise.")}
        startsOn={recurrence.startsOn}
        today={today}
        isExpanded={isCalendarExpanded}
        onToggle={() => setIsCalendarExpanded((isExpanded) => !isExpanded)}
        onChange={onStartsOnChange}
      />
      <FormSection label={t("Aperçu")}>
        <CyclePreview periods={cyclePreviewOf(recurrence, today)} />
      </FormSection>
    </>
  );
}
