import { radius, spacing } from "@/design-system/tokens";
import { createThemedStyles } from "@/design-system/utils/createThemedStyles";

export const useStyles = createThemedStyles((themeColors) => ({
  card: {
    gap: spacing.medium,
    borderRadius: radius.card,
    backgroundColor: themeColors.fill,
    padding: spacing.large,
  },
  lowCard: {
    backgroundColor: themeColors.alertBackground,
  },
  status: {
    alignItems: "center",
    gap: spacing.small,
  },
  statusLabel: {
    alignSelf: "center",
  },
  coverage: {
    textAlign: "center",
  },
}));
