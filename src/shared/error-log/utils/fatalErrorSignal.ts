export type FatalError = {
  message: string;
};

let fatalError: FatalError | null = null;
const listeners = new Set<() => void>();

export function signalFatalError(error: unknown) {
  fatalError = { message: error instanceof Error ? error.message : String(error) };
  listeners.forEach((listener) => listener());
}

export function getFatalError() {
  return fatalError;
}

export function subscribeToFatalError(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetFatalError() {
  fatalError = null;
  listeners.forEach((listener) => listener());
}
