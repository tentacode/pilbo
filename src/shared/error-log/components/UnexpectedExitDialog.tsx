import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Dialog } from "@/design-system/components/Dialog/Dialog";

import { sendErrorReport } from "../utils/sendErrorReport";
import { clearPendingExitDialog, hasPendingExitDialog } from "../utils/session";

export function UnexpectedExitDialog() {
  const { t } = useTranslation("common");
  const [isVisible, setIsVisible] = useState(hasPendingExitDialog);

  useEffect(() => {
    if (isVisible) {
      clearPendingExitDialog();
    }
  }, [isVisible]);

  const close = () => setIsVisible(false);

  return (
    <Dialog
      isVisible={isVisible}
      icon="alert"
      title={t("Pilbo s’est fermée de façon inattendue")}
      message={t("Voulez-vous nous envoyer un rapport ? Vous pourrez le relire avant l’envoi.")}
      confirmAction={{
        label: t("Envoyer un rapport"),
        onPress: () => {
          close();
          sendErrorReport();
        },
      }}
      cancelAction={{ label: t("Plus tard"), onPress: close }}
      onRequestClose={close}
    />
  );
}
