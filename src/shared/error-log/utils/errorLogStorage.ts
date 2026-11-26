import { randomUUID } from "expo-crypto";

import type { Breadcrumb } from "./breadcrumbs";
import type { DeviceContext } from "./deviceContext";
import { readJson, removeJson, writeJson } from "./jsonStorage";
import { sanitizeErrorMessage, sanitizeErrorStack } from "./sanitizeErrorText";

export type ErrorLogEntryType =
  | "render"
  | "fatal"
  | "non-fatal"
  | "promise"
  | "unexpected-exit"
  | "native-crash"
  | "anr"
  | "low-memory";

export type NativeExitDetails = {
  reason: string;
  trace: string | null;
};

export type ErrorLogEntry = {
  id: string;
  occurredAt: string;
  type: ErrorLogEntryType;
  message: string;
  stack: string | null;
  route: string | null;
  context: DeviceContext;
  breadcrumbs: Breadcrumb[];
  nativeDetails?: NativeExitDetails;
};

export type NewErrorLogEntry = Omit<ErrorLogEntry, "id">;

const ERROR_LOG_KEY = "error-log.entries";
export const MAXIMUM_ERROR_LOG_ENTRIES = 20;

function readEntries(): ErrorLogEntry[] {
  const entries = readJson<unknown>(ERROR_LOG_KEY, []);
  return Array.isArray(entries) ? (entries as ErrorLogEntry[]) : [];
}

function sanitizeEntry(entry: NewErrorLogEntry): ErrorLogEntry {
  return {
    ...entry,
    id: randomUUID(),
    message: sanitizeErrorMessage(entry.message),
    stack: entry.stack === null ? null : sanitizeErrorStack(entry.stack),
    nativeDetails: entry.nativeDetails && {
      reason: entry.nativeDetails.reason,
      trace:
        entry.nativeDetails.trace === null ? null : sanitizeErrorStack(entry.nativeDetails.trace),
    },
  };
}

export function addErrorLogEntry(entry: NewErrorLogEntry): ErrorLogEntry {
  const sanitizedEntry = sanitizeEntry(entry);
  const entries = [...readEntries(), sanitizedEntry];
  writeJson(ERROR_LOG_KEY, entries.slice(-MAXIMUM_ERROR_LOG_ENTRIES));
  return sanitizedEntry;
}

export function getErrorLogEntries(): ErrorLogEntry[] {
  return readEntries().reverse();
}

export function hasErrorLogEntries() {
  return readEntries().length > 0;
}

export function clearErrorLog() {
  removeJson(ERROR_LOG_KEY);
}
