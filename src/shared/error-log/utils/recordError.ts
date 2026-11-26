import { getBreadcrumbs } from "./breadcrumbs";
import { getCurrentRoute } from "./currentRoute";
import { getDeviceContext } from "./deviceContext";
import { addErrorLogEntry, type ErrorLogEntry, type ErrorLogEntryType } from "./errorLogStorage";

function describeError(error: unknown) {
  if (error instanceof Error) {
    return { message: `${error.name}: ${error.message}`, stack: error.stack ?? null };
  }
  return { message: String(error), stack: null };
}

export function recordError(type: ErrorLogEntryType, error: unknown): ErrorLogEntry | null {
  try {
    return addErrorLogEntry({
      ...describeError(error),
      occurredAt: new Date().toISOString(),
      type,
      route: getCurrentRoute(),
      context: getDeviceContext(),
      breadcrumbs: getBreadcrumbs(),
    });
  } catch {
    return null;
  }
}
