import { StyleSheet } from "react-native";

import { spacing } from "@/design-system/tokens";

export const styles = StyleSheet.create({
  sections: {
    gap: spacing.section,
  },
  endedSection: {
    gap: spacing.small,
  },
  sectionTitle: {
    paddingHorizontal: spacing.large,
  },
});
