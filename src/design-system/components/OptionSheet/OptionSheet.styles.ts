import { borderWidth, radius, sizes, spacing } from "../../tokens";
import { createThemedStyles } from "../../utils/createThemedStyles";

export const useStyles = createThemedStyles((themeColors) => ({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: themeColors.backdrop,
  },
  dismissArea: {
    flex: 1,
  },
  panel: {
    maxHeight: "92%",
    gap: spacing.medium,
    paddingTop: spacing.dialogPadding,
    paddingHorizontal: spacing.dialogPadding,
    borderTopLeftRadius: radius.largeCard,
    borderTopRightRadius: radius.largeCard,
    backgroundColor: themeColors.background,
  },
  scroll: {
    flexShrink: 1,
  },
  group: {
    borderRadius: radius.group,
    backgroundColor: themeColors.fill,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.medium,
    minHeight: sizes.listRowMinimumHeight,
    paddingVertical: spacing.small,
    paddingHorizontal: spacing.large,
  },
  topBorder: {
    borderTopWidth: borderWidth.regular,
    borderTopColor: themeColors.separator,
  },
  pressed: {
    backgroundColor: themeColors.separator,
  },
  texts: {
    flex: 1,
    gap: spacing.tiny,
  },
}));
