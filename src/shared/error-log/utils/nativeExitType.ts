import type { ErrorLogEntryType } from "./errorLogStorage";

const CRASH_TYPES: Record<string, ErrorLogEntryType> = {
  crash: "native-crash",
  "crash-native": "native-crash",
  anr: "anr",
  "low-memory": "low-memory",
};

export function errorLogTypeOfNativeExit(reason: string): ErrorLogEntryType | null {
  return CRASH_TYPES[reason] ?? null;
}

const USER_EXIT_REASONS = new Set(["user-requested", "user-stopped"]);

export function isUserNativeExit(reason: string) {
  return USER_EXIT_REASONS.has(reason);
}
