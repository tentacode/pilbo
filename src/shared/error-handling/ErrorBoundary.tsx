import type { ErrorBoundaryProps } from "expo-router";

import { recordError } from "@/shared/error-log/utils/recordError";

import { ErrorScreen } from "./ErrorScreen";

const DUPLICATE_WINDOW_MILLISECONDS = 5000;

let lastRecordedError: { message: string; stack?: string; at: number } | null = null;

// React renders a failing screen again, which throws a new Error with the same message and stack
function isDuplicate(error: Error, now: number) {
  return (
    lastRecordedError !== null &&
    lastRecordedError.message === error.message &&
    lastRecordedError.stack === error.stack &&
    now - lastRecordedError.at < DUPLICATE_WINDOW_MILLISECONDS
  );
}

// Recorded during the render so that ErrorScreen already offers to send the report
function recordRenderErrorOnce(error: Error) {
  const now = Date.now();
  if (!isDuplicate(error, now)) {
    recordError("render", error);
  }
  lastRecordedError = { message: error.message, stack: error.stack, at: now };
}

export function ErrorBoundary({ error }: ErrorBoundaryProps) {
  recordRenderErrorOnce(error);
  return <ErrorScreen details={error.message} />;
}
