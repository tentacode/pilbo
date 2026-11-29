import { borderWidth, spacing } from "@/design-system/tokens";
import { createThemedStyles } from "@/design-system/utils/createThemedStyles";

export const useStyles = createThemedStyles((themeColors) => ({
  screen: {
    flex: 1,
    backgroundColor: themeColors.background,
  },
  content: {
    gap: spacing.medium,
    paddingBottom: spacing.extraLarge,
  },
  back: {
    paddingHorizontal: spacing.large,
  },
  body: {
    gap: spacing.extraLarge,
    paddingHorizontal: spacing.large,
  },
  footer: {
    paddingTop: spacing.sheetFooterTop,
    paddingHorizontal: spacing.large,
    borderTopWidth: borderWidth.regular,
    borderTopColor: themeColors.line,
    backgroundColor: themeColors.background,
  },
}));
