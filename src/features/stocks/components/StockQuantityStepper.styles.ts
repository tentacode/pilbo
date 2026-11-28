import { fontFamily, fontSize, spacing } from "@/design-system/tokens";
import { createThemedStyles } from "@/design-system/utils/createThemedStyles";

export const useStyles = createThemedStyles((themeColors) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.medium,
  },
  quantity: {
    flex: 1,
    alignItems: "stretch",
  },
  unit: {
    textAlign: "center",
  },
  input: {
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    fontFamily: fontFamily.display,
    fontSize: fontSize.bigNumber,
  },
  lowInput: {
    color: themeColors.alertInk,
  },
}));
