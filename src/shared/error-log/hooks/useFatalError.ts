import { useSyncExternalStore } from "react";

import { getFatalError, subscribeToFatalError } from "../utils/fatalErrorSignal";

export function useFatalError() {
  return useSyncExternalStore(subscribeToFatalError, getFatalError);
}
