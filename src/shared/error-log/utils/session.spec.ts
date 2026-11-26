import { appendBreadcrumb, clearBreadcrumbs } from "./breadcrumbs";
import { clearErrorLog, getErrorLogEntries } from "./errorLogStorage";
import { clearLastExitInfo, getLastExitInfo } from "./nativeCrashCapture";
import {
  clearPendingExitDialog,
  hasPendingExitDialog,
  markSessionClosed,
  markSessionInBackground,
  markSessionRunning,
  recordPreviousSessionExit,
} from "./session";

const sessionStart = new Date("2026-11-26T10:00:00.000Z");

describe("session", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearErrorLog();
    clearBreadcrumbs();
    clearPendingExitDialog();
    markSessionClosed();
  });

  it("records an unexpected exit when the session was still running", () => {
    appendBreadcrumb("press", "before-session", new Date("2026-11-26T09:00:00.000Z"));
    markSessionRunning(sessionStart);
    appendBreadcrumb("navigation", "/med", new Date("2026-11-26T10:01:00.000Z"));
    appendBreadcrumb("press", "med-form:submit", new Date("2026-11-26T10:02:00.000Z"));

    recordPreviousSessionExit(new Date("2026-11-26T10:05:00.000Z"));

    const [entry] = getErrorLogEntries();
    expect(entry.type).toBe("unexpected-exit");
    expect(entry.occurredAt).toBe("2026-11-26T10:02:00.000Z");
    expect(entry.message).toBe(
      "Unexpected exit while in foreground, after the last breadcrumb and before the relaunch at 2026-11-26T10:05:00.000Z",
    );
    expect(entry.route).toBe("/med");
    expect(entry.breadcrumbs.map(({ name }) => name)).toEqual(["app", "/med", "med-form:submit"]);
    expect(hasPendingExitDialog()).toBe(true);
  });

  it("records the exit only once", () => {
    markSessionRunning(sessionStart);

    recordPreviousSessionExit();
    recordPreviousSessionExit();

    expect(getErrorLogEntries()).toHaveLength(1);
  });

  it("records nothing when the session was closed", () => {
    markSessionRunning(sessionStart);
    markSessionInBackground();

    recordPreviousSessionExit();

    expect(getErrorLogEntries()).toEqual([]);
    expect(hasPendingExitDialog()).toBe(false);
  });

  it("records nothing after a fatal error closed the session", () => {
    markSessionRunning(sessionStart);
    markSessionClosed();

    recordPreviousSessionExit();

    expect(getErrorLogEntries()).toEqual([]);
  });

  it.each([
    ["crash-native", "native-crash"],
    ["crash", "native-crash"],
    ["anr", "anr"],
    ["low-memory", "low-memory"],
    ["signaled", "unexpected-exit"],
  ])("merges the native exit reason %s as %s", (reason, type) => {
    jest.mocked(getLastExitInfo).mockReturnValueOnce({
      reason,
      occurredAt: Date.parse("2026-11-26T10:05:00.000Z"),
      description: "Input dispatching timed out",
      trace: "at Med.name('Doliprane')",
    });
    markSessionRunning(sessionStart);

    recordPreviousSessionExit();

    const [entry] = getErrorLogEntries();
    expect(entry.type).toBe(type);
    expect(entry.occurredAt).toBe("2026-11-26T10:05:00.000Z");
    expect(entry.message).toBe(`Unexpected exit (${reason}): Input dispatching timed out`);
    expect(entry.nativeDetails).toEqual({ reason, trace: "at Med.name('…')" });
    expect(clearLastExitInfo).toHaveBeenCalled();
  });

  it.each(["user-requested", "user-stopped"])(
    "records nothing when the person closed the app (%s)",
    (reason) => {
      jest.mocked(getLastExitInfo).mockReturnValueOnce({
        reason,
        occurredAt: Date.parse("2026-11-26T10:05:00.000Z"),
        description: "remove task",
        trace: null,
      });
      markSessionRunning(sessionStart);

      recordPreviousSessionExit();

      expect(getErrorLogEntries()).toEqual([]);
      expect(hasPendingExitDialog()).toBe(false);
      expect(clearLastExitInfo).toHaveBeenCalled();
    },
  );

  it("records a native crash that happened in background, without the dialog", () => {
    jest.mocked(getLastExitInfo).mockReturnValueOnce({
      reason: "crash",
      occurredAt: null,
      description: null,
      trace: "java.lang.IllegalStateException",
    });

    recordPreviousSessionExit();

    expect(getErrorLogEntries()[0].type).toBe("native-crash");
    expect(hasPendingExitDialog()).toBe(false);
  });

  it("ignores a low memory kill in background", () => {
    jest.mocked(getLastExitInfo).mockReturnValueOnce({
      reason: "low-memory",
      occurredAt: null,
      description: null,
      trace: null,
    });

    recordPreviousSessionExit();

    expect(getErrorLogEntries()).toEqual([]);
  });
});
