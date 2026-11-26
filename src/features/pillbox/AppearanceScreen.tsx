import { router } from "expo-router";
import { useRef, useState } from "react";
import { AccessibilityInfo, type ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button/Button";
import { Sheet } from "@/design-system/components/Sheet/Sheet";
import { useReduceMotion } from "@/design-system/hooks/useReduceMotion";

import { AppearancePreview } from "./components/AppearancePreview";
import { ColorField } from "./components/ColorField";
import { CustomColorPanel } from "./components/CustomColorPanel";
import { ShapeField } from "./components/ShapeField";
import { SizeField } from "./components/SizeField";
import type { Med, PillDesign, PillShape } from "@/domain/med";
import { useColorEditing } from "./hooks/useColorEditing";
import { useIntakeDraft } from "./hooks/useIntakeDraft";
import { useMedDraftContext } from "./hooks/useMedDraft";
import { DEFAULT_PILL_DESIGN, initialColorCount } from "./utils/medDraft";
import { formatPreviewLabel } from "./utils/formatters";
import { type ColorCount, colorCountOf, randomPillDesign, withShape } from "./utils/pillDesign";
import { styles } from "./AppearanceScreen.styles";
import { formatIntakeTime } from "@/shared/i18n/formatters";
import { addBreadcrumb } from "@/shared/error-log/utils/breadcrumbs";

type AppearanceScreenProps = {
  initialDesign: PillDesign;
  initialColorCount: ColorCount;
  previewMed: Pick<Med, "name" | "strength">;
  previewContext: string;
  onValidate: (design: PillDesign) => void;
};

export function AppearanceScreen({
  initialDesign,
  initialColorCount,
  previewMed,
  previewContext,
  onValidate,
}: AppearanceScreenProps) {
  const { t } = useTranslation("pillbox");
  const [design, setDesign] = useState(initialDesign);
  const colorEditing = useColorEditing(design, setDesign, initialColorCount);
  const reduceMotion = useReduceMotion();
  const scrollReference = useRef<ScrollView>(null);
  const isCustomColorPanelRevealRequested = useRef(false);

  function openCustomColorPanel() {
    isCustomColorPanelRevealRequested.current = true;
    colorEditing.openCustomColorPanel();
  }

  function changeShape(shape: PillShape) {
    const designWithShape = withShape(design, shape);
    if (colorCountOf(designWithShape) !== colorCountOf(design)) {
      colorEditing.syncColorCount(designWithShape);
    }
    setDesign(designWithShape);
  }

  function randomizeDesign() {
    const randomDesign = randomPillDesign(design);
    colorEditing.closeCustomColorPanel();
    colorEditing.syncColorCount(randomDesign);
    setDesign(randomDesign);
    AccessibilityInfo.announceForAccessibility(formatPreviewLabel(t, randomDesign));
  }

  function revealCustomColorPanel() {
    if (isCustomColorPanelRevealRequested.current) {
      isCustomColorPanelRevealRequested.current = false;
      requestAnimationFrame(() =>
        scrollReference.current?.scrollToEnd({ animated: !reduceMotion }),
      );
    }
  }

  return (
    <Sheet
      title={t("Apparence")}
      leftAction={{
        label: t("Annuler"),
        onPress: () => {
          addBreadcrumb("appearance:cancel");
          router.back();
        },
      }}
      footer={
        <Button
          label={t("Valider")}
          icon="check"
          onPress={() => {
            addBreadcrumb("appearance:validate");
            onValidate(design);
          }}
        />
      }
      scrollReference={scrollReference}
    >
      <View style={styles.content}>
        <AppearancePreview
          design={design}
          med={previewMed}
          context={previewContext}
          onRandomize={randomizeDesign}
        />
        <ShapeField design={design} onChange={changeShape} />
        <SizeField size={design.size} onChange={(size) => setDesign({ ...design, size })} />
        <ColorField
          design={design}
          colorCount={colorEditing.colorCount}
          activeHalf={colorEditing.activeHalf}
          isCustomColorPanelOpen={colorEditing.isCustomColorPanelOpen}
          onColorCountChange={colorEditing.selectColorCount}
          onActiveHalfChange={colorEditing.selectHalf}
          onColorChange={colorEditing.selectSwatchColor}
          onCustomColorPress={openCustomColorPanel}
        >
          {colorEditing.isCustomColorPanelOpen ? (
            <CustomColorPanel
              {...colorEditing.customColor}
              onChange={colorEditing.changeCustomColor}
              onLayout={revealCustomColorPanel}
            />
          ) : null}
        </ColorField>
      </View>
    </Sheet>
  );
}

function DraftAppearanceScreen({ previewContext }: { previewContext?: string }) {
  const { t } = useTranslation("pillbox");
  const { draft, setDraft } = useMedDraftContext();
  return (
    <AppearanceScreen
      initialDesign={draft?.design ?? DEFAULT_PILL_DESIGN}
      initialColorCount={draft === null ? 2 : initialColorCount(draft)}
      previewMed={{
        name: draft?.name.trim() || t("Votre médicament"),
        strength: draft?.strength.trim() ?? "",
      }}
      previewContext={previewContext ?? draft?.detail.trim() ?? ""}
      onValidate={(design) => {
        setDraft((current) => (current === null ? current : { ...current, design }));
        router.back();
      }}
    />
  );
}

export function IntakeAppearanceScreen() {
  const { draft } = useIntakeDraft();
  return <DraftAppearanceScreen previewContext={formatIntakeTime(draft.time)} />;
}

export function MedsAppearanceScreen() {
  return <DraftAppearanceScreen />;
}
