import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { Text } from "@/design-system/components/Text/Text";

import { useStyles } from "./OptionalSectionTitle.styles";

type OptionalSectionTitleProps = {
  title: string;
};

export function OptionalSectionTitle({ title }: OptionalSectionTitleProps) {
  const styles = useStyles();
  const { t } = useTranslation("pillbox");
  const optional = t("Facultatif");
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${title}, ${optional}`}
      style={styles.title}
    >
      <Text variant="heading">{title}</Text>
      <View style={styles.tag}>
        <Text variant="smallBold" tone="secondary">
          {optional}
        </Text>
      </View>
    </View>
  );
}
