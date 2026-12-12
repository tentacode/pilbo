import { useId } from "react";
import { ClipPath, Defs, G, Path, Rect } from "react-native-svg";

import { useThemeColors } from "../../hooks/useThemeColors";
import { PILL_CENTER, pillStrokes, TALL_SHAPE_SCALE } from "./Pill.styles";

type NailPolishPillProps = {
  colors: [string, string];
  scale: number;
  outlineRatio: number;
  showsDetails: boolean;
};

const NAIL_POLISH_ROTATION = 20;
const BRUSH_STRIPE_WIDTH = 0.9;

export function NailPolishPill({ colors, scale, outlineRatio, showsDetails }: NailPolishPillProps) {
  const themeColors = useThemeColors();
  const strokes = pillStrokes(themeColors, scale * TALL_SHAPE_SCALE, outlineRatio);
  const bottleClipIdentifier = useId();
  const [polishColor, bottleColor] = colors;
  return (
    <G scale={TALL_SHAPE_SCALE} originX={PILL_CENTER} originY={PILL_CENTER}>
      <Defs>
        <ClipPath id={bottleClipIdentifier}>
          <Rect
            x={11.4}
            y={20.4}
            width={17.2}
            height={15.2}
            rx={4.1}
            transform={`rotate(${NAIL_POLISH_ROTATION} 20 20)`}
          />
        </ClipPath>
      </Defs>
      <G rotation={NAIL_POLISH_ROTATION} originX={PILL_CENTER} originY={PILL_CENTER}>
        <Rect x={10.5} y={19.5} width={19} height={17} rx={5} fill={bottleColor} />
      </G>
      <Rect
        x={0}
        y={25}
        width={40}
        height={15}
        fill={polishColor}
        clipPath={`url(#${bottleClipIdentifier})`}
      />
      <G rotation={NAIL_POLISH_ROTATION} originX={PILL_CENTER} originY={PILL_CENTER}>
        <Rect x={10.5} y={19.5} width={19} height={17} rx={5} fill="none" {...strokes.outline} />
        <Rect
          x={16}
          y={16.5}
          width={8}
          height={3}
          rx={0.8}
          fill={bottleColor}
          {...strokes.outline}
        />
        <Rect
          x={15.5}
          y={3}
          width={9}
          height={13.5}
          rx={2}
          fill={bottleColor}
          {...strokes.outline}
        />
        {showsDetails && (
          <Path
            d="M18 5.5v8.5M20 5.5v8.5M22 5.5v8.5"
            {...strokes.scoreLine}
            strokeWidth={BRUSH_STRIPE_WIDTH}
          />
        )}
      </G>
    </G>
  );
}
