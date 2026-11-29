import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { Text } from "@/design-system/components/Text/Text";

import { useStyles } from "./WizardProgress.styles";

type WizardProgressProps = {
  step: number;
  stepCount: number;
};

export function WizardProgress({ step, stepCount }: WizardProgressProps) {
  const styles = useStyles();
  const { t } = useTranslation("pillbox");
  return (
    <View style={styles.progress}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.bar}
      >
        {Array.from({ length: stepCount }, (_, index) => (
          <View key={index} style={[styles.segment, index < step && styles.doneSegment]} />
        ))}
      </View>
      <Text variant="smallBold" tone="secondary">
        {t("Étape {{step}} sur {{stepCount}}", { step, stepCount })}
      </Text>
    </View>
  );
}
