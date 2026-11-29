import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { Rhythm } from "@/features/pillbox/utils/intakeDraft";
import { FormSection } from "./FormSection";
import { IntakeRecurrenceRow } from "./IntakeRecurrenceRow";
import { RhythmSheet } from "./RhythmSheet";

type IntakeRhythmFieldProps = {
  rhythm: Rhythm;
  recurrence: string;
  nextIntake: string | null;
  onRhythmChange: (rhythm: Rhythm) => void;
  onOpenRecurrence: () => void;
};

export function IntakeRhythmField({
  rhythm,
  recurrence,
  nextIntake,
  onRhythmChange,
  onOpenRecurrence,
}: IntakeRhythmFieldProps) {
  const { t } = useTranslation("pillbox");
  const [isSheetVisible, setIsSheetVisible] = useState(false);

  function handleSelect(selectedRhythm: Rhythm) {
    setIsSheetVisible(false);
    onRhythmChange(selectedRhythm);
    if (selectedRhythm !== "everyDay") {
      onOpenRecurrence();
    }
  }

  return (
    <FormSection label={t("Rythme")}>
      <IntakeRecurrenceRow
        recurrence={recurrence}
        nextIntake={nextIntake}
        onPress={() => setIsSheetVisible(true)}
      />
      <RhythmSheet
        isVisible={isSheetVisible}
        rhythm={rhythm}
        onSelect={handleSelect}
        onRequestClose={() => setIsSheetVisible(false)}
      />
    </FormSection>
  );
}
