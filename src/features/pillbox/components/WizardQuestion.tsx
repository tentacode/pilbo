import { View } from "react-native";

import { Text } from "@/design-system/components/Text/Text";

import { styles } from "./WizardQuestion.styles";

type WizardQuestionProps = {
  title: string;
  subtitle?: string;
};

export function WizardQuestion({ title, subtitle }: WizardQuestionProps) {
  return (
    <View style={styles.question}>
      <Text variant="mediumHeading" accessibilityRole="header">
        {title}
      </Text>
      {subtitle === undefined ? null : (
        <Text variant="callout" tone="secondary">
          {subtitle}
        </Text>
      )}
    </View>
  );
}
