import { AccessibilityInfo } from "react-native";
import { useTranslation } from "react-i18next";

import { SegmentedControl } from "@/design-system/components/SegmentedControl/SegmentedControl";

import { FormSection } from "@/features/pillbox/components/FormSection";
import type { EditedIntakeStatus } from "@/features/today/queries/saveIntakeLogChange";

type IntakeLogStatusFieldProps = {
  status: EditedIntakeStatus;
  initialStatus: EditedIntakeStatus;
  isToday: boolean;
  onChange: (status: EditedIntakeStatus) => void;
};

export function IntakeLogStatusField({
  status,
  initialStatus,
  isToday,
  onChange,
}: IntakeLogStatusFieldProps) {
  const { t } = useTranslation("today");
  const clearHelp = isToday
    ? t("Ce que vous aviez noté sera effacé. La prise pourra de nouveau être modifiée.")
    : t("Ce que vous aviez noté sera effacé. La prise sera affichée comme non prise.");
  const hasRecordedStatus = initialStatus !== "none";

  function handleChange(nextStatus: EditedIntakeStatus) {
    onChange(nextStatus);
    if (hasRecordedStatus && nextStatus === "none" && status !== "none") {
      AccessibilityInfo.announceForAccessibilityWithOptions(clearHelp, { queue: true });
    }
  }

  return (
    <FormSection
      label={t("Statut")}
      help={hasRecordedStatus && status === "none" ? clearHelp : undefined}
    >
      <SegmentedControl
        options={[
          { value: "taken", label: t("Prise") },
          { value: "skipped", label: t("Ignorée") },
          { value: "missed", label: t("Oubliée") },
          { value: "none", label: t("Effacer") },
        ]}
        selectedValue={status}
        onChange={handleChange}
        accessibilityLabel={t("Statut")}
      />
    </FormSection>
  );
}
