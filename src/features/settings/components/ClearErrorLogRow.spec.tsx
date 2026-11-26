import { fireEvent, render, screen } from "@testing-library/react-native";

import { buildTestErrorLogEntry } from "@/shared/error-log/testHelpers";
import { addBreadcrumb, getBreadcrumbs } from "@/shared/error-log/utils/breadcrumbs";
import { addErrorLogEntry, getErrorLogEntries } from "@/shared/error-log/utils/errorLogStorage";

import { ClearErrorLogRow } from "./ClearErrorLogRow";

describe("ClearErrorLogRow", () => {
  beforeEach(() => {
    addErrorLogEntry(buildTestErrorLogEntry());
    addBreadcrumb("med-form:submit");
  });

  it("asks for a confirmation and keeps the report when cancelled", async () => {
    await render(<ClearErrorLogRow />);

    await fireEvent.press(screen.getByRole("button", { name: "Effacer le rapport" }));
    expect(screen.getByRole("header", { name: "Effacer le rapport ?" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Annuler" }));

    expect(getErrorLogEntries()).not.toEqual([]);
    expect(screen.queryByRole("header", { name: "Effacer le rapport ?" })).not.toBeOnTheScreen();
  });

  it("clears the errors and the breadcrumbs once confirmed", async () => {
    await render(<ClearErrorLogRow />);

    await fireEvent.press(screen.getByRole("button", { name: "Effacer le rapport" }));
    await fireEvent.press(screen.getByRole("button", { name: "Effacer" }));

    expect(getErrorLogEntries()).toEqual([]);
    expect(getBreadcrumbs()).toEqual([]);
  });
});
