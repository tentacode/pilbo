import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button/Button";
import { nextDueDate } from "@/domain/recurrence";
import { useLanguage } from "@/shared/i18n/hooks/useLanguage";

import { IntakeDraftErrorDialog } from "./components/IntakeDraftErrorDialog";
import { IntakeEndsOnField } from "./components/IntakeEndsOnField";
import { IntakeRhythmField } from "./components/IntakeRhythmField";
import { IntakeTimeRow } from "./components/IntakeTimeRow";
import { MedBadges } from "./components/MedBadges";
import { WizardQuestion } from "./components/WizardQuestion";
import { WizardStepScreen } from "./components/WizardStepScreen";
import { useIntakeDraft } from "./hooks/useIntakeDraft";
import { recurrenceOf, rhythmOf } from "./utils/intakeDraft";
import { formatNextIntake, formatRecurrence } from "./utils/recurrenceFormatters";
import { type IntakeDraftError, validateIntakeDraft } from "./utils/validators";

export function NewIntakeScheduleScreen() {
  const { t } = useTranslation("pillbox");
  const { t: translateCommon } = useTranslation("common");
  const language = useLanguage();
  const intakeDraft = useIntakeDraft();
  const { draft } = intakeDraft;
  const [draftError, setDraftError] = useState<IntakeDraftError | null>(null);
  const [isEndsOnExpanded, setIsEndsOnExpanded] = useState(false);
  const now = new Date();
  const nextIntakeDate = nextDueDate(recurrenceOf(draft), now, false);

  function handleContinue() {
    const error = validateIntakeDraft(draft);
    if (error !== null) {
      setDraftError(error);
      return;
    }
    router.push("/new-intake/review");
  }

  return (
    <WizardStepScreen
      step={2}
      backLabel={t("Retour")}
      onBack={() => router.back()}
      footer={<Button label={translateCommon("Continuer")} onPress={handleContinue} />}
    >
      <MedBadges medQuantities={draft.medQuantities} />
      <WizardQuestion title={t("Quand les prenez-vous ?")} />
      <IntakeTimeRow time={draft.time} onChange={intakeDraft.setTime} />
      <IntakeRhythmField
        rhythm={rhythmOf(recurrenceOf(draft))}
        recurrence={formatRecurrence(t, language, recurrenceOf(draft))}
        nextIntake={
          draft.rhythm === "everyDay" || nextIntakeDate === null
            ? null
            : formatNextIntake(t, language, nextIntakeDate, now)
        }
        onRhythmChange={intakeDraft.setRhythm}
        onOpenRecurrence={() => router.push("/new-intake/recurrence")}
      />
      <IntakeEndsOnField
        endsOn={draft.endsOn}
        startsOn={draft.startsOn}
        today={now}
        isExpanded={isEndsOnExpanded}
        onToggle={() => setIsEndsOnExpanded((isExpanded) => !isExpanded)}
        onChange={intakeDraft.setEndsOn}
      />
      <IntakeDraftErrorDialog error={draftError} onClose={() => setDraftError(null)} />
    </WizardStepScreen>
  );
}
