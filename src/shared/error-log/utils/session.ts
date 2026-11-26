import { appendBreadcrumb, type Breadcrumb, getBreadcrumbsSince } from "./breadcrumbs";
import { getDeviceContext } from "./deviceContext";
import { addErrorLogEntry } from "./errorLogStorage";
import { readJson, removeJson, writeJson } from "./jsonStorage";
import { clearLastExitInfo, getLastExitInfo, type NativeExitInfo } from "./nativeCrashCapture";
import { errorLogTypeOfNativeExit, isUserNativeExit } from "./nativeExitType";

type SessionState = { status: "running"; startedAt: string } | { status: "closed" };

const SESSION_KEY = "error-log.session";
const PENDING_EXIT_DIALOG_KEY = "error-log.pending-exit-dialog";
const APP_BREADCRUMB_NAME = "app";

function readSession(): SessionState {
  return readJson<SessionState>(SESSION_KEY, { status: "closed" });
}

export function markSessionRunning(now = new Date()) {
  writeJson(SESSION_KEY, { status: "running", startedAt: now.toISOString() });
  appendBreadcrumb("foreground", APP_BREADCRUMB_NAME, now);
}

export function markSessionClosed() {
  writeJson(SESSION_KEY, { status: "closed" });
}

export function markSessionInBackground(now = new Date()) {
  markSessionClosed();
  appendBreadcrumb("background", APP_BREADCRUMB_NAME, now);
}

function readNativeExitInfo(): NativeExitInfo | null {
  try {
    const exitInfo = getLastExitInfo();
    clearLastExitInfo();
    return exitInfo;
  } catch {
    return null;
  }
}

function exitMessage(exitInfo: NativeExitInfo | null, now: Date) {
  if (exitInfo === null) {
    return `Unexpected exit while in foreground, after the last breadcrumb and before the relaunch at ${now.toISOString()}`;
  }
  return [`Unexpected exit (${exitInfo.reason})`, exitInfo.description].filter(Boolean).join(": ");
}

function lastRoute(breadcrumbs: Breadcrumb[]) {
  return breadcrumbs.findLast((breadcrumb) => breadcrumb.kind === "navigation")?.name ?? null;
}

export function recordPreviousSessionExit(now = new Date()) {
  const session = readSession();
  const exitInfo = readNativeExitInfo();
  const nativeType = exitInfo === null ? null : errorLogTypeOfNativeExit(exitInfo.reason);
  if (exitInfo !== null && isUserNativeExit(exitInfo.reason)) {
    markSessionClosed();
    return;
  }
  const isRunning = session.status === "running";
  const isBackgroundCrash = !isRunning && nativeType !== null && nativeType !== "low-memory";
  if (!isRunning && !isBackgroundCrash) {
    return;
  }
  const breadcrumbs = isRunning ? getBreadcrumbsSince(session.startedAt) : [];
  addErrorLogEntry({
    occurredAt:
      exitInfo?.occurredAt != null
        ? new Date(exitInfo.occurredAt).toISOString()
        : (breadcrumbs.at(-1)?.at ?? now.toISOString()),
    type: nativeType ?? "unexpected-exit",
    message: exitMessage(exitInfo, now),
    stack: null,
    route: lastRoute(breadcrumbs),
    context: getDeviceContext(),
    breadcrumbs,
    ...(exitInfo && { nativeDetails: { reason: exitInfo.reason, trace: exitInfo.trace } }),
  });
  markSessionClosed();
  if (isRunning) {
    writeJson(PENDING_EXIT_DIALOG_KEY, true);
  }
}

export function hasPendingExitDialog() {
  return readJson<boolean>(PENDING_EXIT_DIALOG_KEY, false) === true;
}

export function clearPendingExitDialog() {
  removeJson(PENDING_EXIT_DIALOG_KEY);
}
