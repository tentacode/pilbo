import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button/Button";
import { Sheet } from "@/design-system/components/Sheet/Sheet";
import { nextDueDate } from "@/domain/recurrence";

import { DeleteIntakeDialog } from "./components/DeleteIntakeDialog";
import { DiscardChangesDialog } from "./components/DiscardChangesDialog";
import { IntakeDraftErrorDialog } from "./components/IntakeDraftErrorDialog";
import { IntakeEndsOnField } from "./components/IntakeEndsOnField";
import { IntakeMedsField } from "./components/IntakeMedsField";
import { IntakeRhythmField } from "./components/IntakeRhythmField";
import { IntakeSoundField } from "./components/IntakeSoundField";
import { IntakeTimeRow } from "./components/IntakeTimeRow";
import { ReminderIntervalField } from "./components/ReminderIntervalField";
import { useAddMedHref } from "./hooks/useAddMedHref";
import { useIntakeActions } from "./hooks/useIntakeActions";
import { useIntakeDraft } from "./hooks/useIntakeDraft";
import { useModalClosing } from "./hooks/useModalClosing";
import { recurrenceOf, rhythmOf } from "./utils/intakeDraft";
import { formatNextIntake, formatRecurrence } from "./utils/recurrenceFormatters";
import { type IntakeDraftError, validateIntakeDraft } from "./utils/validators";
import { styles } from "./IntakeEditScreen.styles";
import { formatIntakeTime } from "@/shared/i18n/formatters";
import { useLanguage } from "@/shared/i18n/hooks/useLanguage";
import { addBreadcrumb } from "@/shared/error-log/utils/breadcrumbs";

export function IntakeEditScreen() {
  const { t } = useTranslation("pillbox");
  const intakeDraft = useIntakeDraft();
  const { draft, initialDraft } = intakeDraft;
  const modalClosing = useModalClosing(intakeDraft.isDirty);
  const intakeActions = useIntakeActions();
  const [draftError, setDraftError] = useState<IntakeDraftError | null>(null);
  const [isDeleteDialogVisible, setIsDeleteDialogVisible] = useState(false);
  const [isEndsOnExpanded, setIsEndsOnExpanded] = useState(false);
  const savedIntakeId = initialDraft.intakeId;
  const language = useLanguage();
  const addMedHref = useAddMedHref();
  const now = new Date();
  const nextIntakeDate = nextDueDate(recurrenceOf(draft), now, intakeDraft.isHandledToday);

  function handleSave() {
    addBreadcrumb("intake-form:save");
    const error = validateIntakeDraft(draft);
    if (error !== null) {
      setDraftError(error);
      return;
    }
    intakeActions.save(draft);
    modalClosing.close();
  }

  function handleDelete() {
    addBreadcrumb("intake-form:delete");
    setIsDeleteDialogVisible(false);
    if (savedIntakeId !== undefined) {
      intakeActions.archive(savedIntakeId);
    }
    modalClosing.close();
  }

  return (
    <Sheet
      title={
        savedIntakeId === undefined
          ? t("Nouvelle prise")
          : t("Prise de {{time}}", { time: formatIntakeTime(initialDraft.time) })
      }
      leftAction={{
        label: t("Annuler"),
        onPress: () => {
          addBreadcrumb("intake-form:cancel");
          modalClosing.requestClose();
        },
      }}
      footer={<Button label={t("Enregistrer")} icon="check" onPress={handleSave} />}
    >
      <View style={styles.content}>
        <IntakeMedsField
          medQuantities={draft.medQuantities}
          onEditMed={(medId) => router.push({ pathname: "/intake/med", params: { medId } })}
          onQuantityChange={intakeDraft.setQuantity}
          onRemove={intakeDraft.removeMed}
          onAddMed={() => router.push(addMedHref)}
        />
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
          onOpenRecurrence={() => router.push("/intake/recurrence")}
        />
        <IntakeEndsOnField
          endsOn={draft.endsOn}
          startsOn={draft.startsOn}
          today={now}
          isExpanded={isEndsOnExpanded}
          onToggle={() => setIsEndsOnExpanded((isExpanded) => !isExpanded)}
          onChange={intakeDraft.setEndsOn}
        />
        <ReminderIntervalField
          minutes={draft.reminderIntervalMinutes}
          onChange={intakeDraft.setReminderInterval}
        />
        <IntakeSoundField sound={draft.sound} onPress={() => router.push("/intake/sound")} />
        {savedIntakeId === undefined ? null : (
          <View style={styles.deleteButton}>
            <Button
              label={t("Supprimer cette prise")}
              variant="text"
              onPress={() => setIsDeleteDialogVisible(true)}
            />
          </View>
        )}
      </View>
      <IntakeDraftErrorDialog error={draftError} onClose={() => setDraftError(null)} />
      <DeleteIntakeDialog
        isVisible={isDeleteDialogVisible}
        onDelete={handleDelete}
        onCancel={() => setIsDeleteDialogVisible(false)}
      />
      <DiscardChangesDialog
        isVisible={modalClosing.isDiscardDialogVisible}
        onDiscard={modalClosing.confirmDiscard}
        onContinue={modalClosing.cancelDiscard}
      />
    </Sheet>
  );
}
