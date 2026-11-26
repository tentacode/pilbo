import { i18n } from "@/shared/i18n/i18n";

import { buildTestErrorLogEntry } from "../testHelpers";
import type { ErrorLogEntry } from "./errorLogStorage";
import {
  type ErrorReportInput,
  formatErrorReport,
  formatErrorReportSubject,
  MAXIMUM_REPORT_LENGTH,
} from "./formatErrorReport";

const t = i18n.getFixedT(null, "common");

function buildEntry(changes: Partial<ErrorLogEntry> = {}): ErrorLogEntry {
  return { id: "entry", ...buildTestErrorLogEntry(), ...changes };
}

function buildInput(changes: Partial<ErrorReportInput> = {}): ErrorReportInput {
  return {
    entries: [],
    context: buildTestErrorLogEntry().context,
    route: "/settings",
    breadcrumbs: [{ at: "2026-11-26T10:00:05.000Z", kind: "press", name: "med-form:submit" }],
    ...changes,
  };
}

describe("formatErrorReport", () => {
  it("starts with a sentence for the person, then the context", () => {
    const report = formatErrorReport(t, buildInput());

    expect(report.startsWith("Décrivez le problème en quelques mots, juste ici :\n")).toBe(true);
    expect(report).toContain("App: 1.2.0 (12) prod");
    expect(report).toContain("Device: iOS 26.1, iPhone");
    expect(report).toContain("Route: /settings");
  });

  it("shows the current breadcrumbs when there is no entry", () => {
    const report = formatErrorReport(t, buildInput());

    expect(report).toContain("Entries: 0");
    expect(report).toContain("10:00:05 press med-form:submit");
  });

  it("details the last entry and summarizes the older ones", () => {
    const report = formatErrorReport(
      t,
      buildInput({
        entries: [
          buildEntry({
            type: "anr",
            message: "Unexpected exit (anr)",
            stack: "at save (index.bundle:1:2)",
            nativeDetails: { reason: "anr", trace: '"main" prio=5' },
            breadcrumbs: [{ at: "2026-11-26T09:59:00.000Z", kind: "navigation", name: "/med" }],
          }),
          buildEntry({ occurredAt: "2026-11-25T08:00:00.000Z", type: "fatal", message: "Oops" }),
        ],
      }),
    );

    expect(report).toContain("== Last error ==\n2026-11-26T10:00:00.000Z anr /today");
    expect(report).toContain("Stack:\nat save (index.bundle:1:2)");
    expect(report).toContain('Native reason: anr\nNative trace:\n"main" prio=5');
    expect(report).toContain("09:59:00 navigation /med");
    expect(report).toContain("== Older errors ==\n2026-11-25T08:00:00.000Z fatal Oops");
    expect(report).not.toContain("10:00:05 press med-form:submit");
  });

  it("truncates the stack first to respect the maximum length", () => {
    const report = formatErrorReport(
      t,
      buildInput({
        entries: [
          buildEntry({ stack: "s".repeat(MAXIMUM_REPORT_LENGTH * 2) }),
          buildEntry({ message: "Older error" }),
        ],
      }),
    );

    expect(report.length).toBeLessThanOrEqual(MAXIMUM_REPORT_LENGTH);
    expect(report).toContain("Stack:\nsss");
    expect(report).toContain("Older error");
  });

  it("then drops the older entries", () => {
    const olderEntries = Array.from({ length: 200 }, (_, index) =>
      buildEntry({ message: `Older error ${index} ${"m".repeat(70)}` }),
    );
    const report = formatErrorReport(
      t,
      buildInput({ entries: [buildEntry({ stack: "at save" }), ...olderEntries] }),
    );

    expect(report.length).toBeLessThanOrEqual(MAXIMUM_REPORT_LENGTH);
    expect(report).toContain("Older error 0");
    expect(report).not.toContain("Older error 199");
    expect(report).toMatch(/\(\d+ more\)$/);
  });

  it("is written in English", async () => {
    await i18n.changeLanguage("en");

    expect(formatErrorReport(t, buildInput())).toContain(
      "Describe the problem in a few words, right here:",
    );
    expect(formatErrorReportSubject(t, buildInput().context)).toBe("Pilbo error report 1.2.0 (12)");
  });
});

describe("formatErrorReportSubject", () => {
  it("has the version and the build", () => {
    expect(formatErrorReportSubject(t, buildInput().context)).toBe(
      "Rapport d'erreur Pilbo 1.2.0 (12)",
    );
  });
});
