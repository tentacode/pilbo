import { radius, spacing } from "@/design-system/tokens";
import { createThemedStyles } from "@/design-system/utils/createThemedStyles";

export const useStyles = createThemedStyles((themeColors) => ({
  title: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.small,
  },
  tag: {
    paddingVertical: spacing.chipVertical,
    paddingHorizontal: spacing.small,
    borderRadius: radius.round,
    backgroundColor: themeColors.accentSoft,
  },
}));
