import { borderWidth, radius, spacing } from "@/design-system/tokens";
import { createThemedStyles } from "@/design-system/utils/createThemedStyles";

export const useStyles = createThemedStyles((themeColors) => ({
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.small,
  },
  badge: {
    paddingVertical: spacing.chipVertical,
    paddingHorizontal: spacing.medium,
    borderRadius: radius.round,
    borderWidth: borderWidth.thin,
    borderColor: themeColors.line,
    backgroundColor: themeColors.surface,
  },
}));
