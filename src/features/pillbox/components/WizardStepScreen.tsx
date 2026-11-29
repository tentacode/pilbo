import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BackButton } from "@/design-system/components/BackButton/BackButton";
import { ScrollRevealProvider, useScrollReveal } from "@/design-system/hooks/useScrollReveal";
import { spacing } from "@/design-system/tokens";

import { NEW_INTAKE_STEP_COUNT } from "@/features/pillbox/utils/newIntakeSteps";
import { WizardProgress } from "./WizardProgress";
import { useStyles } from "./WizardStepScreen.styles";

type WizardStepScreenProps = {
  step: number;
  backLabel: string;
  onBack: () => void;
  footer?: ReactNode;
  children: ReactNode;
};

export function WizardStepScreen({
  step,
  backLabel,
  onBack,
  footer,
  children,
}: WizardStepScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { reveal, scrollViewReference, scrollProps } = useScrollReveal();
  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scrollViewReference}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.medium }]}
        {...scrollProps}
      >
        <View style={styles.back}>
          <BackButton label={backLabel} onPress={onBack} />
        </View>
        <View style={styles.body}>
          <WizardProgress step={step} stepCount={NEW_INTAKE_STEP_COUNT} />
          <ScrollRevealProvider reveal={reveal}>{children}</ScrollRevealProvider>
        </View>
      </ScrollView>
      {footer === undefined ? null : (
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.medium }]}>
          {footer}
        </View>
      )}
    </View>
  );
}
