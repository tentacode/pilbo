import { synchronousStorage } from "@/shared/storage/synchronousStorage";

import { buildTestErrorLogEntry } from "../testHelpers";

import {
  addErrorLogEntry,
  clearErrorLog,
  getErrorLogEntries,
  hasErrorLogEntries,
  MAXIMUM_ERROR_LOG_ENTRIES,
} from "./errorLogStorage";

function buildEntry(message: string) {
  return buildTestErrorLogEntry({ message });
}

describe("errorLogStorage", () => {
  beforeEach(() => {
    clearErrorLog();
  });

  it("is empty at first", () => {
    expect(getErrorLogEntries()).toEqual([]);
    expect(hasErrorLogEntries()).toBe(false);
  });

  it("returns the most recent entry first", () => {
    addErrorLogEntry(buildEntry("first"));
    addErrorLogEntry(buildEntry("second"));

    expect(getErrorLogEntries().map(({ message }) => message)).toEqual(["second", "first"]);
  });

  it(`keeps only the last ${MAXIMUM_ERROR_LOG_ENTRIES} entries`, () => {
    for (let index = 0; index < MAXIMUM_ERROR_LOG_ENTRIES + 3; index += 1) {
      addErrorLogEntry(buildEntry(`error-${index}`));
    }

    const entries = getErrorLogEntries();
    expect(entries).toHaveLength(MAXIMUM_ERROR_LOG_ENTRIES);
    expect(entries[0].message).toBe(`error-${MAXIMUM_ERROR_LOG_ENTRIES + 2}`);
    expect(entries.at(-1)?.message).toBe("error-3");
  });

  it("sanitizes the message, the stack and the native trace", () => {
    addErrorLogEntry({
      ...buildEntry("Failed query: select 1\nparams: Doliprane"),
      stack: "Error: 'Doliprane'\n    at save (index.bundle:1:2)",
      nativeDetails: { reason: "anr", trace: "at Med.name('Doliprane')" },
    });

    const [entry] = getErrorLogEntries();
    expect(entry.message).toBe("Failed query: select 1\nparams: …");
    expect(entry.stack).toBe("Error: '…'\n    at save (index.bundle:1:2)");
    expect(entry.nativeDetails?.trace).toBe("at Med.name('…')");
  });

  it("reads an invalid log as an empty log", () => {
    synchronousStorage.setItem("error-log.entries", "{not json");

    expect(getErrorLogEntries()).toEqual([]);
    expect(() => addErrorLogEntry(buildEntry("after"))).not.toThrow();
    expect(getErrorLogEntries()).toHaveLength(1);
  });

  it("clears the log", () => {
    addErrorLogEntry(buildEntry("first"));

    clearErrorLog();

    expect(getErrorLogEntries()).toEqual([]);
  });
});
