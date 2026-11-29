import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button/Button";
import { Text } from "@/design-system/components/Text/Text";

import { PillboxEmptyIllustration } from "./PillboxEmptyIllustration";
import { styles } from "./PillboxEmptyState.styles";

type NewIntakeEmptyStateProps = {
  onAddMed: () => void;
};

export function NewIntakeEmptyState({ onAddMed }: NewIntakeEmptyStateProps) {
  const { t } = useTranslation("pillbox");
  return (
    <View style={styles.container}>
      <PillboxEmptyIllustration />
      <Text variant="heading" accessibilityRole="header" style={styles.text}>
        {t("Aucun médicament pour l'instant")}
      </Text>
      <Text variant="callout" tone="secondary" style={[styles.text, styles.body]}>
        {t(
          "Ajoutez un médicament que vous prenez à ce moment-là. Vous pourrez en ajouter d'autres juste après.",
        )}
      </Text>
      <View style={styles.actions}>
        <Button label={t("Nouveau médicament")} icon="plus" onPress={onAddMed} />
      </View>
    </View>
  );
}
