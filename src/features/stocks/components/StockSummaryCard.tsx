import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { Text } from "@/design-system/components/Text/Text";

import { formatCoverage } from "@/features/stocks/utils/formatters";
import { stockRatio, type StockForecast } from "@/features/stocks/utils/stockForecast";
import { StockProgressBar } from "./StockProgressBar";
import { StockQuantityStepper } from "./StockQuantityStepper";
import { StockStatusLabel } from "./StockStatusLabel";
import { useStyles } from "./StockSummaryCard.styles";
import { useLanguage } from "@/shared/i18n/hooks/useLanguage";

type StockSummaryCardProps = {
  quantity: number;
  forecast: StockForecast;
  onQuantityChange: (quantity: number) => void;
};

export function StockSummaryCard({ quantity, forecast, onQuantityChange }: StockSummaryCardProps) {
  const styles = useStyles();
  const { t } = useTranslation("stocks");
  const language = useLanguage();
  const isLow = forecast.status === "low";
  const statusTexts = {
    low: quantity === 0 ? t("Stock vide") : t("Stock bas"),
    sufficient: t("Suffisant"),
  };
  const statusText = forecast.status === "noSchedule" ? undefined : statusTexts[forecast.status];
  const coverage = formatCoverage(t, language, forecast);
  const ratio = stockRatio(forecast);

  return (
    <View style={[styles.card, isLow && styles.lowCard]}>
      <StockQuantityStepper quantity={quantity} isLow={isLow} onChange={onQuantityChange} />
      <View
        accessible
        accessibilityLabel={[statusText, `${coverage.emphasis}${coverage.rest}`]
          .filter(Boolean)
          .join(", ")}
        style={styles.status}
      >
        {statusText === undefined ? null : (
          <StockStatusLabel text={statusText} isLow={isLow} style={styles.statusLabel} />
        )}
        <Text style={styles.coverage}>
          <Text variant="bodyBold">{coverage.emphasis}</Text>
          {coverage.rest}
        </Text>
      </View>
      {ratio === undefined ? null : <StockProgressBar ratio={ratio} isLow={isLow} />}
    </View>
  );
}
