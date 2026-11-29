import { useTranslation } from "react-i18next";

import {
  OptionSheet,
  type OptionSheetOption,
} from "@/design-system/components/OptionSheet/OptionSheet";

import type { Rhythm } from "@/features/pillbox/utils/intakeDraft";

type RhythmSheetProps = {
  isVisible: boolean;
  rhythm: Rhythm;
  onSelect: (rhythm: Rhythm) => void;
  onRequestClose: () => void;
};

export function RhythmSheet({ isVisible, rhythm, onSelect, onRequestClose }: RhythmSheetProps) {
  const { t } = useTranslation("pillbox");
  const options: OptionSheetOption<Rhythm>[] = [
    { value: "everyDay", label: t("Tous les jours") },
    {
      value: "someDays",
      label: t("Certains jours de la semaine"),
      example: t("Ex. lundi, mercredi et vendredi"),
      hasDisclosure: true,
    },
    {
      value: "weekly",
      label: t("Une semaine sur deux, trois ou quatre"),
      example: t("Ex. lundi et mardi, une semaine sur deux"),
      hasDisclosure: true,
    },
    {
      value: "monthly",
      label: t("Un jour par mois"),
      example: t("Ex. le 1er, un mois sur trois"),
      hasDisclosure: true,
    },
    {
      value: "cycle",
      label: t("Cycle"),
      example: t("Ex. 21 jours de prise, puis 7 jours de pause"),
      hasDisclosure: true,
    },
  ];
  return (
    <OptionSheet
      isVisible={isVisible}
      title={t("Rythme")}
      options={options}
      selectedValue={rhythm}
      cancelLabel={t("Annuler")}
      onSelect={onSelect}
      onRequestClose={onRequestClose}
    />
  );
}
