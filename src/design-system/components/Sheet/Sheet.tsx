import type { ReactNode, Ref } from "react";
import { ScrollView, View } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScrollRevealProvider, useScrollReveal } from "../../hooks/useScrollReveal";
import { spacing } from "../../tokens";
import { useStyles } from "./Sheet.styles";
import { SheetHeader } from "./SheetHeader";
import type { SheetAction } from "./SheetNavigationButton";

type SheetProps = {
  title: string;
  leftAction: SheetAction;
  rightAction?: SheetAction;
  footer?: ReactNode;
  scrollReference?: Ref<ScrollView>;
  children: ReactNode;
};

export function Sheet({
  title,
  leftAction,
  rightAction,
  footer,
  scrollReference,
  children,
}: SheetProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const keyboard = useReanimatedKeyboardAnimation();
  const { reveal, scrollViewReference, scrollProps } = useScrollReveal(scrollReference);
  const footerKeyboardStyle = useAnimatedStyle(() => ({
    paddingBottom: Math.max(-keyboard.height.get(), insets.bottom) + spacing.medium,
  }));
  return (
    <View style={styles.sheet}>
      <SheetHeader title={title} leftAction={leftAction} rightAction={rightAction} />
      <ScrollView
        ref={scrollViewReference}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        {...scrollProps}
      >
        <ScrollRevealProvider reveal={reveal}>{children}</ScrollRevealProvider>
      </ScrollView>
      {footer ? (
        <Animated.View style={[styles.footer, footerKeyboardStyle]}>{footer}</Animated.View>
      ) : null}
    </View>
  );
}
