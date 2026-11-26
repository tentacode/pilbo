import { useEffect } from "react";
import { AppState } from "react-native";

import { markSessionInBackground, markSessionRunning } from "../utils/session";

export function useSessionTracking() {
  useEffect(() => {
    let isInBackground = AppState.currentState !== "active";
    if (!isInBackground) {
      markSessionRunning();
    }
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && isInBackground) {
        isInBackground = false;
        markSessionRunning();
      } else if (state === "background" && !isInBackground) {
        isInBackground = true;
        markSessionInBackground();
      }
    });
    return () => subscription.remove();
  }, []);
}
