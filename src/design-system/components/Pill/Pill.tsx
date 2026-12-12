import Svg, { G } from "react-native-svg";

import type { PillDesign } from "@/domain/med";

import { sizes } from "../../tokens";
import { CapsulePill } from "./CapsulePill";
import { DropsPill } from "./DropsPill";
import { NailPolishPill } from "./NailPolishPill";
import { OvalPill } from "./OvalPill";
import {
  outlineRatioFor,
  PILL_CENTER,
  PILL_VIEWBOX,
  pillScales,
  showsDetailsAt,
} from "./Pill.styles";
import { RoundPill } from "./RoundPill";
import { SachetPill } from "./SachetPill";
import { SoftgelPill } from "./SoftgelPill";
import { SquarePill } from "./SquarePill";
import { SyrupPill } from "./SyrupPill";
import { TrianglePill } from "./TrianglePill";
import { TubePill } from "./TubePill";

type PillProps = {
  design: PillDesign;
  displaySize?: number;
};

export function Pill({ design, displaySize = sizes.pillInList }: PillProps) {
  const scale = pillScales[design.size];
  return (
    <Svg width={displaySize} height={displaySize} viewBox={PILL_VIEWBOX} accessible={false}>
      <G scale={scale} originX={PILL_CENTER} originY={PILL_CENTER}>
        <PillShape
          design={design}
          scale={scale}
          outlineRatio={outlineRatioFor(displaySize)}
          showsDetails={showsDetailsAt(displaySize)}
        />
      </G>
    </Svg>
  );
}

type PillShapeProps = {
  design: PillDesign;
  scale: number;
  outlineRatio: number;
  showsDetails: boolean;
};

function PillShape({ design, showsDetails, ...strokeProps }: PillShapeProps) {
  switch (design.shape) {
    case "round":
      return <RoundPill colors={design.colors} {...strokeProps} />;
    case "oval":
      return <OvalPill colors={design.colors} {...strokeProps} />;
    case "capsule":
      return <CapsulePill colors={design.colors} {...strokeProps} />;
    case "softgel":
      return <SoftgelPill colors={design.colors} {...strokeProps} />;
    case "triangle":
      return <TrianglePill colors={design.colors} {...strokeProps} />;
    case "square":
      return <SquarePill colors={design.colors} {...strokeProps} />;
    case "sachet":
      return <SachetPill colors={design.colors} {...strokeProps} />;
    case "tube":
      return <TubePill colors={design.colors} {...strokeProps} />;
    case "syrup":
      return <SyrupPill colors={design.colors} {...strokeProps} />;
    case "drops":
      return <DropsPill colors={design.colors} {...strokeProps} />;
    case "nailPolish":
      return <NailPolishPill colors={design.colors} showsDetails={showsDetails} {...strokeProps} />;
  }
}
