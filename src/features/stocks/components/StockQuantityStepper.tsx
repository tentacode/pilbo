import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { StepperButton, StepperInput } from "@/design-system/components/Stepper/Stepper";
import { Text } from "@/design-system/components/Text/Text";
import { maximumFontScale } from "@/design-system/tokens";
import { STOCK_QUANTITY } from "@/domain/stock";

import { formatPillUnit } from "@/features/stocks/utils/formatters";
import { useStyles } from "./StockQuantityStepper.styles";

type StockQuantityStepperProps = {
  quantity: number;
  isLow: boolean;
  onChange: (quantity: number) => void;
};

export function StockQuantityStepper({ quantity, isLow, onChange }: StockQuantityStepperProps) {
  const styles = useStyles();
  const { t } = useTranslation("stocks");
  const canDecrement = quantity > STOCK_QUANTITY.minimum;
  const canIncrement = quantity < STOCK_QUANTITY.maximum;

  return (
    <View style={styles.row}>
      <StepperButton
        icon="minus"
        label={t("Un comprimé de moins")}
        isDisabled={!canDecrement}
        onPress={() => onChange(quantity - 1)}
      />
      <View style={styles.quantity}>
        <StepperInput
          value={quantity}
          min={STOCK_QUANTITY.minimum}
          max={STOCK_QUANTITY.maximum}
          label={t("Comprimés restants")}
          onChange={onChange}
          maxFontSizeMultiplier={maximumFontScale.stockQuantity}
          style={[styles.input, isLow && styles.lowInput]}
        />
        <Text
          tone="secondary"
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={styles.unit}
        >
          {formatPillUnit(t, quantity)}
        </Text>
      </View>
      <StepperButton
        icon="plus"
        label={t("Un comprimé de plus")}
        isDisabled={!canIncrement}
        onPress={() => onChange(quantity + 1)}
      />
    </View>
  );
}
