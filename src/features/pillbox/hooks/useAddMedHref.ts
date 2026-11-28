import type { Href } from "expo-router";

import { useAllMeds } from "./useAllMeds";

export function useAddMedHref(): Href {
  const meds = useAllMeds();
  return meds.length === 0 ? "/intake/med" : "/intake/med-picker";
}
