import { signalFatalError } from "./utils/fatalErrorSignal";
import { recordError } from "./utils/recordError";
import { markSessionClosed, recordPreviousSessionExit } from "./utils/session";

type PromiseRejectionTracker = {
  enablePromiseRejectionTracker?: (options: {
    allRejections: boolean;
    onUnhandled: (id: number, rejection: unknown) => void;
    onHandled: (id: number) => void;
  }) => void;
};

function installGlobalHandler() {
  const previousHandler = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
    if (isFatal) {
      recordError("fatal", error);
      markSessionClosed();
      signalFatalError(error);
      return;
    }
    recordError("non-fatal", error);
    previousHandler(error, isFatal);
  });
  return previousHandler;
}

function installPromiseRejectionTracking(
  previousHandler: (error: unknown, isFatal?: boolean) => void,
) {
  const hermes = (globalThis as { HermesInternal?: PromiseRejectionTracker | null }).HermesInternal;
  hermes?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (id, rejection) => {
      recordError("promise", rejection);
      if (__DEV__) {
        previousHandler(new Error(`Uncaught (in promise, id: ${id})`, { cause: rejection }), false);
      }
    },
    onHandled: () => {},
  });
}

export function installErrorHandlers() {
  recordPreviousSessionExit();
  const previousHandler = installGlobalHandler();
  installPromiseRejectionTracking(previousHandler);
}
