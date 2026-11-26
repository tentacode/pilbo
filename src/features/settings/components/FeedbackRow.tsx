import { useTranslation } from "react-i18next";

import { SettingsRow } from "./SettingsRow";

type FeedbackRowProps = {
  label: string;
  onPress: () => void;
};

export function FeedbackRow({ label, onPress }: FeedbackRowProps) {
  const { t } = useTranslation("settings");
  return (
    <SettingsRow
      label={label}
      hasChevron
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityHint={t("Ouvre un e-mail à l’équipe Pilbo")}
    />
  );
}
