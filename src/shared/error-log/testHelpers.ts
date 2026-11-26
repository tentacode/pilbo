import type { NewErrorLogEntry } from "./utils/errorLogStorage";

export function buildTestErrorLogEntry(changes: Partial<NewErrorLogEntry> = {}): NewErrorLogEntry {
  return {
    occurredAt: "2026-11-26T10:00:00.000Z",
    type: "non-fatal",
    message: "TypeError: undefined is not a function",
    stack: null,
    route: "/today",
    context: {
      version: "1.2.0",
      build: "12",
      variant: "prod",
      system: "iOS 26.1",
      model: "iPhone",
    },
    breadcrumbs: [],
    ...changes,
  };
}
