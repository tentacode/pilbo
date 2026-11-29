import { borderWidth, sizes, spacing } from "@/design-system/tokens";
import { createThemedStyles } from "@/design-system/utils/createThemedStyles";

export const useStyles = createThemedStyles((themeColors) => ({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: spacing.medium,
    minHeight: sizes.listRowMinimumHeight,
    paddingVertical: spacing.small,
    paddingHorizontal: spacing.large,
  },
  separatedRow: {
    borderTopWidth: borderWidth.regular,
    borderTopColor: themeColors.separator,
  },
  pausedRow: {
    backgroundColor: themeColors.separator,
  },
  dates: {
    flexShrink: 1,
    textAlign: "right",
  },
}));
