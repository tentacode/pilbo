import { radius, sizes, spacing } from "@/design-system/tokens";
import { createThemedStyles } from "@/design-system/utils/createThemedStyles";

export const useStyles = createThemedStyles((themeColors) => ({
  progress: {
    gap: spacing.small,
  },
  bar: {
    flexDirection: "row",
    gap: spacing.extraSmall,
  },
  segment: {
    flex: 1,
    height: sizes.compactProgressBarHeight,
    borderRadius: radius.round,
    backgroundColor: themeColors.progressTrack,
  },
  doneSegment: {
    backgroundColor: themeColors.ink,
  },
}));
