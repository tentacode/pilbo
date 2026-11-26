import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Dialog } from "@/design-system/components/Dialog/Dialog";
import { clearBreadcrumbs } from "@/shared/error-log/utils/breadcrumbs";
import { clearErrorLog } from "@/shared/error-log/utils/errorLogStorage";

import { SettingsRow } from "./SettingsRow";

export function ClearErrorLogRow() {
  const { t } = useTranslation("settings");
  const label = t("Effacer le rapport");
  const [isDialogVisible, setIsDialogVisible] = useState(false);

  const handleClear = () => {
    setIsDialogVisible(false);
    clearErrorLog();
    clearBreadcrumbs();
  };

  return (
    <>
      <SettingsRow
        label={label}
        labelTone="alert"
        onPress={() => setIsDialogVisible(true)}
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityHint={t("Efface les erreurs et le fil d’actions gardés sur le téléphone")}
      />
      <Dialog
        isVisible={isDialogVisible}
        icon="trash"
        tone="warning"
        title={t("Effacer le rapport ?")}
        message={t("Les erreurs enregistrées et le fil d’actions seront effacés.")}
        confirmAction={{ label: t("Effacer"), onPress: handleClear }}
        cancelAction={{ label: t("Annuler"), onPress: () => setIsDialogVisible(false) }}
        onRequestClose={() => setIsDialogVisible(false)}
      />
    </>
  );
}
