import type { TFunction } from "i18next";

import type { Breadcrumb } from "./breadcrumbs";
import type { DeviceContext } from "./deviceContext";
import type { ErrorLogEntry } from "./errorLogStorage";

export const MAXIMUM_REPORT_LENGTH = 6000;
const SHORT_MESSAGE_LENGTH = 80;
const TRUNCATED = "…";

export type ErrorReportInput = {
  entries: ErrorLogEntry[];
  context: DeviceContext;
  route: string | null;
  breadcrumbs: Breadcrumb[];
};

type ReportLimits = {
  stackLength: number;
  olderEntryCount: number;
};

function truncate(text: string, maximumLength: number) {
  if (text.length <= maximumLength) {
    return text;
  }
  return maximumLength <= 0 ? TRUNCATED : `${text.slice(0, maximumLength)}${TRUNCATED}`;
}

function formatContext(context: DeviceContext) {
  return [
    `App: ${context.version ?? "?"} (${context.build ?? "?"}) ${context.variant}`,
    `Device: ${context.system}, ${context.model ?? "?"}`,
  ];
}

function formatBreadcrumbs(breadcrumbs: Breadcrumb[]) {
  if (breadcrumbs.length === 0) {
    return ["Breadcrumbs: none"];
  }
  return [
    "Breadcrumbs:",
    ...breadcrumbs.map(({ at, kind, name }) => `${at.slice(11, 19)} ${kind} ${name}`),
  ];
}

function formatLastEntry(entry: ErrorLogEntry, stackLength: number) {
  const lines = [
    "== Last error ==",
    `${entry.occurredAt} ${entry.type} ${entry.route ?? "?"}`,
    ...(entry.context ? formatContext(entry.context) : []),
    `Message: ${entry.message}`,
  ];
  if (entry.stack) {
    lines.push("Stack:", truncate(entry.stack, stackLength));
  }
  if (entry.nativeDetails) {
    lines.push(`Native reason: ${entry.nativeDetails.reason}`);
    if (entry.nativeDetails.trace) {
      lines.push("Native trace:", truncate(entry.nativeDetails.trace, stackLength));
    }
  }
  return [...lines, ...formatBreadcrumbs(entry.breadcrumbs)];
}

function formatOlderEntry(entry: ErrorLogEntry) {
  const message = truncate(entry.message.replace(/\s+/g, " "), SHORT_MESSAGE_LENGTH);
  return `${entry.occurredAt} ${entry.type} ${message}`;
}

function buildReport(t: TFunction<"common">, input: ErrorReportInput, limits: ReportLimits) {
  const [lastEntry, ...olderEntries] = input.entries;
  const lines = [
    t("Décrivez le problème en quelques mots, juste ici :"),
    "",
    "",
    "",
    `---- ${t("Rapport technique, sans donnée de santé")} ----`,
    ...formatContext(input.context),
    `Route: ${input.route ?? "?"}`,
    `Entries: ${input.entries.length}`,
    "",
  ];
  if (lastEntry === undefined) {
    lines.push(...formatBreadcrumbs(input.breadcrumbs));
  } else {
    lines.push(...formatLastEntry(lastEntry, limits.stackLength));
  }
  const keptOlderEntries = olderEntries.slice(0, limits.olderEntryCount);
  if (keptOlderEntries.length > 0) {
    lines.push("", "== Older errors ==", ...keptOlderEntries.map(formatOlderEntry));
  }
  if (keptOlderEntries.length < olderEntries.length) {
    lines.push(`(${olderEntries.length - keptOlderEntries.length} more)`);
  }
  return lines.join("\n");
}

export function formatErrorReportSubject(t: TFunction<"common">, context: DeviceContext) {
  return t("Rapport d'erreur Pilbo {{version}} ({{build}})", {
    version: context.version ?? "?",
    build: context.build ?? "?",
  });
}

export function formatErrorReport(t: TFunction<"common">, input: ErrorReportInput) {
  const olderEntryCount = Math.max(0, input.entries.length - 1);
  const fullReport = buildReport(t, input, { stackLength: Infinity, olderEntryCount });
  if (fullReport.length <= MAXIMUM_REPORT_LENGTH) {
    return fullReport;
  }
  const withoutStackLength = buildReport(t, input, { stackLength: 0, olderEntryCount }).length;
  const stackCount =
    (input.entries[0]?.stack ? 1 : 0) + (input.entries[0]?.nativeDetails?.trace ? 1 : 0);
  const stackLength = Math.floor(
    (MAXIMUM_REPORT_LENGTH - withoutStackLength) / Math.max(1, stackCount),
  );
  if (stackLength > 0) {
    return buildReport(t, input, { stackLength, olderEntryCount });
  }
  for (let count = olderEntryCount - 1; count >= 0; count -= 1) {
    const report = buildReport(t, input, { stackLength: 0, olderEntryCount: count });
    if (report.length <= MAXIMUM_REPORT_LENGTH) {
      return report;
    }
  }
  return truncate(
    buildReport(t, input, { stackLength: 0, olderEntryCount: 0 }),
    MAXIMUM_REPORT_LENGTH - TRUNCATED.length,
  );
}
