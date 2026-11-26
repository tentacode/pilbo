import { requireNativeModule } from "expo";

import type { NativeExitInfo } from "./nativeCrashCapture";

type CrashCaptureModule = {
  getLastExitInfo: () => NativeExitInfo | null;
  clearLastExitInfo: () => void;
  simulateUnexpectedExit: () => void;
};

const crashCapture = requireNativeModule<CrashCaptureModule>("CrashCapture");

export function getLastExitInfo(): NativeExitInfo | null {
  return crashCapture.getLastExitInfo();
}

export function clearLastExitInfo() {
  crashCapture.clearLastExitInfo();
}

export function simulateUnexpectedExit() {
  crashCapture.simulateUnexpectedExit();
}
