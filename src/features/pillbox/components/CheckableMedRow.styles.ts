import { borderWidth, radius, sizes, spacing } from "@/design-system/tokens";
import { createThemedStyles } from "@/design-system/utils/createThemedStyles";

export const useStyles = createThemedStyles((themeColors) => ({
  topBorder: {
    borderTopWidth: borderWidth.regular,
    borderTopColor: themeColors.separator,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.medium,
    minHeight: sizes.listRowMinimumHeight,
    paddingVertical: spacing.small,
    paddingHorizontal: spacing.large,
  },
  pressed: {
    backgroundColor: themeColors.separator,
  },
  checkbox: {
    width: sizes.iconLarge,
    height: sizes.iconLarge,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.round,
    borderWidth: borderWidth.selected,
    borderColor: themeColors.inkSecondary,
  },
  checkedCheckbox: {
    borderColor: themeColors.ink,
    backgroundColor: themeColors.ink,
  },
  texts: {
    flex: 1,
    gap: spacing.tiny,
  },
  quantityRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.small,
    paddingBottom: spacing.small,
    paddingHorizontal: spacing.large,
  },
  quantityLabel: {
    flexShrink: 1,
  },
}));
