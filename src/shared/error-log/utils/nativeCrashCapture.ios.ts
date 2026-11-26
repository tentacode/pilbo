import { requireNativeModule } from "expo";

import type { NativeExitInfo } from "./nativeCrashCapture";

type CrashCaptureModule = {
  simulateUnexpectedExit: () => void;
};

export function getLastExitInfo(): NativeExitInfo | null {
  return null;
}

export function clearLastExitInfo() {}

export function simulateUnexpectedExit() {
  requireNativeModule<CrashCaptureModule>("CrashCapture").simulateUnexpectedExit();
}
