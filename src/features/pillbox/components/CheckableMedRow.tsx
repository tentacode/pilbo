import { Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Icon } from "@/design-system/components/Icon/Icon";
import { Pill } from "@/design-system/components/Pill/Pill";
import { Stepper } from "@/design-system/components/Stepper/Stepper";
import { Text } from "@/design-system/components/Text/Text";
import { useThemeColors } from "@/design-system/hooks/useThemeColors";
import { sizes } from "@/design-system/tokens";
import { formatMedLabel, type Med } from "@/domain/med";

import { MAXIMUM_MED_QUANTITY, MINIMUM_MED_QUANTITY } from "@/features/pillbox/utils/validators";
import { useStyles } from "./CheckableMedRow.styles";
import { MedName } from "./MedName";

type CheckableMedRowProps = {
  med: Med;
  quantity: number | null;
  hasTopBorder: boolean;
  onToggle: () => void;
  onQuantityChange: (quantity: number) => void;
};

export function CheckableMedRow({
  med,
  quantity,
  hasTopBorder,
  onToggle,
  onQuantityChange,
}: CheckableMedRowProps) {
  const styles = useStyles();
  const themeColors = useThemeColors();
  const { t } = useTranslation("pillbox");
  const label = formatMedLabel(med);
  const isChecked = quantity !== null;
  return (
    <View style={hasTopBorder && styles.topBorder}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={[label, med.detail].filter(Boolean).join(", ")}
        accessibilityState={{ checked: isChecked }}
        onPress={onToggle}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={[styles.checkbox, isChecked && styles.checkedCheckbox]}>
          {isChecked ? (
            <Icon name="check" size={sizes.iconSmall} color={themeColors.onInk} />
          ) : null}
        </View>
        <Pill design={med.design} displaySize={sizes.pillInPicker} />
        <View style={styles.texts}>
          <MedName med={med} />
        </View>
      </Pressable>
      {quantity === null ? null : (
        <View style={styles.quantityRow}>
          <Text tone="secondary" style={styles.quantityLabel}>
            {t("Combien ?")}
          </Text>
          <Stepper
            value={quantity}
            min={MINIMUM_MED_QUANTITY}
            max={MAXIMUM_MED_QUANTITY}
            onChange={onQuantityChange}
            formatValue={(value) => `${value} ×`}
            labels={{
              value: t("Quantité de {{med}}", { med: label }),
              decrement: t("Retirer un comprimé de {{med}}", { med: label }),
              increment: t("Ajouter un comprimé de {{med}}", { med: label }),
            }}
          />
        </View>
      )}
    </View>
  );
}
