import { router } from "expo-router";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button/Button";
import { addBreadcrumb } from "@/shared/error-log/utils/breadcrumbs";

import { AddMedRow } from "./components/AddMedRow";
import { CheckableMedRow } from "./components/CheckableMedRow";
import { DiscardChangesDialog } from "./components/DiscardChangesDialog";
import { FormGroup } from "./components/FormGroup";
import { NewIntakeEmptyState } from "./components/NewIntakeEmptyState";
import { WizardQuestion } from "./components/WizardQuestion";
import { WizardStepScreen } from "./components/WizardStepScreen";
import { useAllMeds } from "./hooks/useAllMeds";
import { useIntakeDraft } from "./hooks/useIntakeDraft";
import { useModalClosing } from "./hooks/useModalClosing";

const NEW_MED_HREF = "/new-intake/med";

export function NewIntakeMedsScreen() {
  const { t } = useTranslation("pillbox");
  const intakeDraft = useIntakeDraft();
  const { draft } = intakeDraft;
  const closing = useModalClosing(intakeDraft.isDirty);
  const meds = useAllMeds();
  const quantities = new Map(draft.medQuantities.map(({ med, quantity }) => [med.id, quantity]));
  const medCount = draft.medQuantities.length;

  return (
    <WizardStepScreen
      step={1}
      backLabel={t("Pilulier")}
      onBack={() => {
        addBreadcrumb("new-intake:cancel");
        closing.requestClose();
      }}
      footer={
        medCount === 0 ? undefined : (
          <Button
            label={t("Continuer avec {{count}} médicaments", { count: medCount })}
            onPress={() => router.push("/new-intake/schedule")}
          />
        )
      }
    >
      <WizardQuestion
        title={t("Quels médicaments ?")}
        subtitle={meds.length === 0 ? undefined : t("Ceux que vous prenez au même moment.")}
      />
      {meds.length === 0 ? (
        <NewIntakeEmptyState onAddMed={() => router.push(NEW_MED_HREF)} />
      ) : (
        <FormGroup>
          {meds.map((med, index) => (
            <CheckableMedRow
              key={med.id}
              med={med}
              quantity={quantities.get(med.id) ?? null}
              hasTopBorder={index > 0}
              onToggle={() =>
                quantities.has(med.id) ? intakeDraft.removeMed(med.id) : intakeDraft.addMed(med)
              }
              onQuantityChange={(quantity) => intakeDraft.setQuantity(med.id, quantity)}
            />
          ))}
          <AddMedRow
            label={t("Nouveau médicament")}
            hasTopBorder
            onPress={() => router.push(NEW_MED_HREF)}
          />
        </FormGroup>
      )}
      <DiscardChangesDialog
        isVisible={closing.isDiscardDialogVisible}
        onDiscard={closing.confirmDiscard}
        onContinue={closing.cancelDiscard}
      />
    </WizardStepScreen>
  );
}
