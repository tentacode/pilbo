import { Modal, Pressable, ScrollView, View } from "react-native";
import Animated from "react-native-reanimated";

import { useAccessibilityFocusOnMount } from "../../hooks/useAccessibilityFocusOnMount";
import { useBottomSafeSpacing } from "../../hooks/useBottomSafeSpacing";
import { useReduceMotion } from "../../hooks/useReduceMotion";
import { useSlideUp } from "../ActionSheet/useSlideUp";
import { Button } from "../Button/Button";
import { Text } from "../Text/Text";
import { OptionSheetRow } from "./OptionSheetRow";
import { useStyles } from "./OptionSheet.styles";

export type OptionSheetOption<Value extends string> = {
  value: Value;
  label: string;
  example?: string;
  hasDisclosure?: boolean;
};

type OptionSheetProps<Value extends string> = {
  isVisible: boolean;
  title: string;
  options: OptionSheetOption<Value>[];
  selectedValue: Value;
  cancelLabel: string;
  onSelect: (value: Value) => void;
  onRequestClose: () => void;
};

export function OptionSheet<Value extends string>({
  isVisible,
  onRequestClose,
  ...panelProps
}: OptionSheetProps<Value>) {
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  return (
    <Modal
      visible={isVisible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduceMotion ? "none" : "fade"}
      onRequestClose={onRequestClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={styles.dismissArea}
          onPress={onRequestClose}
        />
        <OptionSheetPanel {...panelProps} onRequestClose={onRequestClose} />
      </View>
    </Modal>
  );
}

type OptionSheetPanelProps<Value extends string> = Omit<OptionSheetProps<Value>, "isVisible">;

function OptionSheetPanel<Value extends string>({
  title,
  options,
  selectedValue,
  cancelLabel,
  onSelect,
  onRequestClose,
}: OptionSheetPanelProps<Value>) {
  const styles = useStyles();
  const bottomSafeSpacing = useBottomSafeSpacing();
  const slideStyle = useSlideUp();
  const titleReference = useAccessibilityFocusOnMount<View>();
  return (
    <Animated.View
      accessibilityViewIsModal
      onAccessibilityEscape={onRequestClose}
      style={[styles.panel, { paddingBottom: bottomSafeSpacing }, slideStyle]}
    >
      <View ref={titleReference} accessible accessibilityRole="header">
        <Text variant="heading">{title}</Text>
      </View>
      <ScrollView style={styles.scroll}>
        <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.group}>
          {options.map((option, index) => (
            <OptionSheetRow
              key={option.value}
              label={option.label}
              example={option.example}
              hasDisclosure={option.hasDisclosure ?? false}
              isSelected={option.value === selectedValue}
              hasTopBorder={index > 0}
              onPress={() => onSelect(option.value)}
            />
          ))}
        </View>
      </ScrollView>
      <Button label={cancelLabel} variant="text" onPress={onRequestClose} />
    </Animated.View>
  );
}
