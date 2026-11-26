import { useTranslation } from "react-i18next";

import { sendErrorReport } from "@/shared/error-log/utils/sendErrorReport";
import { openMail } from "@/shared/mail/openMail";

import { FeedbackRow } from "./FeedbackRow";
import { SettingsSection } from "./SettingsSection";

export function FeedbackSection() {
  const { t } = useTranslation("settings");
  return (
    <SettingsSection title={t("Votre avis")}>
      <FeedbackRow label={t("J'ai trouvé un bug")} onPress={() => sendErrorReport()} />
      <FeedbackRow
        label={t("J'ai une idée")}
        onPress={() => openMail(t("Pilbo : j'ai une idée")).catch(() => {})}
      />
    </SettingsSection>
  );
}
