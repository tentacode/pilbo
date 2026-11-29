import { Pressable, View } from "react-native";

import { useThemeColors } from "../../hooks/useThemeColors";
import { Icon } from "../Icon/Icon";
import { Text } from "../Text/Text";
import { useStyles } from "./OptionSheet.styles";

type OptionSheetRowProps = {
  label: string;
  example?: string;
  hasDisclosure: boolean;
  isSelected: boolean;
  hasTopBorder: boolean;
  onPress: () => void;
};

export function OptionSheetRow({
  label,
  example,
  hasDisclosure,
  isSelected,
  hasTopBorder,
  onPress,
}: OptionSheetRowProps) {
  const styles = useStyles();
  const themeColors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={example === undefined ? label : `${label}. ${example}`}
      accessibilityState={{ checked: isSelected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        hasTopBorder && styles.topBorder,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.texts}>
        <Text variant={isSelected ? "bodyBold" : "body"}>{label}</Text>
        {example === undefined ? null : (
          <Text variant="small" tone="secondary">
            {example}
          </Text>
        )}
      </View>
      {isSelected ? <Icon name="check" color={themeColors.ink} /> : null}
      {hasDisclosure ? <Icon name="chevronRight" color={themeColors.inkSecondary} /> : null}
    </Pressable>
  );
}
