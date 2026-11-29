import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button/Button";
import { nextDueDate } from "@/domain/recurrence";
import { addBreadcrumb } from "@/shared/error-log/utils/breadcrumbs";

import { IntakeCard } from "./components/IntakeCard";
import { IntakeDraftErrorDialog } from "./components/IntakeDraftErrorDialog";
import { IntakeSoundField } from "./components/IntakeSoundField";
import { OptionalSectionTitle } from "./components/OptionalSectionTitle";
import { ReminderIntervalField } from "./components/ReminderIntervalField";
import { WizardQuestion } from "./components/WizardQuestion";
import { WizardStepScreen } from "./components/WizardStepScreen";
import { useIntakeActions } from "./hooks/useIntakeActions";
import { useIntakeDraft } from "./hooks/useIntakeDraft";
import { useWizardLeaving } from "./hooks/useWizardLeaving";
import { previewIntakeOf, recurrenceOf } from "./utils/intakeDraft";
import { type IntakeDraftError, validateIntakeDraft } from "./utils/validators";
import { styles } from "./NewIntakeReviewScreen.styles";

export function NewIntakeReviewScreen() {
  const { t } = useTranslation("pillbox");
  const leave = useWizardLeaving();
  const intakeDraft = useIntakeDraft();
  const { draft } = intakeDraft;
  const intakeActions = useIntakeActions();
  const [draftError, setDraftError] = useState<IntakeDraftError | null>(null);
  const now = new Date();
  const nextIntakeDate =
    draft.rhythm === "everyDay" ? null : nextDueDate(recurrenceOf(draft), now, false);

  function handleCreate() {
    addBreadcrumb("new-intake:save");
    const error = validateIntakeDraft(draft);
    if (error !== null) {
      setDraftError(error);
      return;
    }
    intakeActions.save(draft);
    leave();
  }

  return (
    <WizardStepScreen
      step={3}
      backLabel={t("Retour")}
      onBack={() => router.back()}
      footer={<Button label={t("Créer la prise")} icon="check" onPress={handleCreate} />}
    >
      <WizardQuestion
        title={t("Tout est bon ?")}
        subtitle={t("Voici votre prise telle qu'elle apparaîtra chaque jour.")}
      />
      <IntakeCard intake={previewIntakeOf(draft)} nextIntakeDate={nextIntakeDate} now={now} />
      <View style={styles.options}>
        <OptionalSectionTitle title={t("Options")} />
        <ReminderIntervalField
          minutes={draft.reminderIntervalMinutes}
          onChange={intakeDraft.setReminderInterval}
        />
        <IntakeSoundField sound={draft.sound} onPress={() => router.push("/new-intake/sound")} />
      </View>
      <IntakeDraftErrorDialog error={draftError} onClose={() => setDraftError(null)} />
    </WizardStepScreen>
  );
}
