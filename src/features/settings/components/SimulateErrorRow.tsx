import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ActionSheet } from "@/design-system/components/ActionSheet/ActionSheet";
import { addBreadcrumb } from "@/shared/error-log/utils/breadcrumbs";
import { simulateUnexpectedExit } from "@/shared/error-log/utils/nativeCrashCapture";

import { SettingsRow } from "./SettingsRow";

function rejectPromise() {
  Promise.reject(new Error("Simulated unhandled promise rejection"));
}

export function SimulateErrorRow() {
  const { t } = useTranslation("settings");
  const label = t("Simuler une erreur");
  const [isSheetVisible, setIsSheetVisible] = useState(false);
  const [shouldThrowOnRender, setShouldThrowOnRender] = useState(false);

  if (shouldThrowOnRender) {
    throw new Error("Simulated render error from the settings screen");
  }

  const runAndClose = (simulation: string, simulate: () => void) => () => {
    addBreadcrumb(`debug:simulate-${simulation}`);
    setIsSheetVisible(false);
    simulate();
  };

  const actions = [
    {
      label: t("Erreur d’affichage"),
      onPress: runAndClose("render", () => setShouldThrowOnRender(true)),
    },
    {
      label: t("Erreur dans un bouton"),
      onPress: runAndClose("button", () => {
        throw new Error("Simulated error from a button");
      }),
    },
    {
      label: t("Erreur non fatale"),
      onPress: runAndClose("non-fatal", () =>
        ErrorUtils.getGlobalHandler()(new Error("Simulated non-fatal error"), false),
      ),
    },
    { label: t("Promesse rejetée"), onPress: runAndClose("promise", rejectPromise) },
    {
      label: t("Fermeture inattendue"),
      onPress: runAndClose("unexpected-exit", simulateUnexpectedExit),
    },
  ];

  return (
    <>
      <SettingsRow
        label={label}
        onPress={() => setIsSheetVisible(true)}
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityHint={t("Propose plusieurs types d’erreur à simuler")}
      />
      <ActionSheet
        isVisible={isSheetVisible}
        title={label}
        message={t("L’erreur sera enregistrée dans le rapport.")}
        actions={actions}
        cancelLabel={t("Annuler")}
        onRequestClose={() => setIsSheetVisible(false)}
      />
    </>
  );
}
