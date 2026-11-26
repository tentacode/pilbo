import { installErrorHandlers } from "./installErrorHandlers";
import { clearErrorLog, getErrorLogEntries } from "./utils/errorLogStorage";
import { getFatalError, resetFatalError } from "./utils/fatalErrorSignal";
import { markSessionRunning, recordPreviousSessionExit } from "./utils/session";

type RejectionTrackerOptions = {
  onUnhandled: (id: number, rejection: unknown) => void;
};

const enablePromiseRejectionTracker = jest.fn<void, [RejectionTrackerOptions]>();
const globalWithHermes = globalThis as { HermesInternal?: unknown };

describe("installErrorHandlers", () => {
  const originalHandler = ErrorUtils.getGlobalHandler();
  const previousHandler = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
    clearErrorLog();
    resetFatalError();
    globalWithHermes.HermesInternal = { enablePromiseRejectionTracker };
    ErrorUtils.setGlobalHandler(previousHandler);
    installErrorHandlers();
  });

  afterEach(() => {
    ErrorUtils.setGlobalHandler(originalHandler);
    delete globalWithHermes.HermesInternal;
  });

  it("records a non-fatal error and calls the previous handler", () => {
    const error = new Error("Something went wrong");

    ErrorUtils.getGlobalHandler()(error, false);

    expect(getErrorLogEntries()[0]).toMatchObject({
      type: "non-fatal",
      message: "Error: Something went wrong",
    });
    expect(previousHandler).toHaveBeenCalledWith(error, false);
    expect(getFatalError()).toBeNull();
  });

  it("records a fatal error, signals it and does not call the previous handler", () => {
    ErrorUtils.getGlobalHandler()(new Error("Button crashed"), true);

    expect(getErrorLogEntries()[0]).toMatchObject({
      type: "fatal",
      message: "Error: Button crashed",
    });
    expect(getFatalError()).toEqual({ message: "Button crashed" });
    expect(previousHandler).not.toHaveBeenCalled();
  });

  it("closes the session after a fatal error", () => {
    markSessionRunning();

    ErrorUtils.getGlobalHandler()(new Error("Button crashed"), true);
    recordPreviousSessionExit();

    expect(getErrorLogEntries().map(({ type }) => type)).toEqual(["fatal"]);
  });

  it("records an unhandled promise rejection", () => {
    const [[options]] = enablePromiseRejectionTracker.mock.calls;

    options.onUnhandled(1, new Error("Rejected"));

    expect(getErrorLogEntries()[0]).toMatchObject({ type: "promise", message: "Error: Rejected" });
  });

  it("records the previous session exit at startup", () => {
    markSessionRunning();
    clearErrorLog();

    installErrorHandlers();

    expect(getErrorLogEntries()[0].type).toBe("unexpected-exit");
  });
});
