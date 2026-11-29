import { View } from "react-native";

import { Text } from "@/design-system/components/Text/Text";
import { type MedQuantity } from "@/domain/med";

import { useStyles } from "./MedBadges.styles";

type MedBadgesProps = {
  medQuantities: MedQuantity[];
};

export function MedBadges({ medQuantities }: MedBadgesProps) {
  const styles = useStyles();
  return (
    <View style={styles.badges}>
      {medQuantities.map(({ med, quantity }) => (
        <View key={med.id} style={styles.badge}>
          <Text variant="smallBold">{`${med.name} ${quantity} ×`}</Text>
        </View>
      ))}
    </View>
  );
}
