import { fireEvent, render, screen } from "@testing-library/react-native";
import { Linking } from "react-native";

import {
  markSessionClosed,
  markSessionRunning,
  recordPreviousSessionExit,
  hasPendingExitDialog,
} from "../utils/session";
import { clearErrorLog } from "../utils/errorLogStorage";
import { UnexpectedExitDialog } from "./UnexpectedExitDialog";

const title = "Pilbo s’est fermée de façon inattendue";

describe("UnexpectedExitDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    clearErrorLog();
    markSessionClosed();
  });

  it("is hidden after a normal exit", async () => {
    recordPreviousSessionExit();

    await render(<UnexpectedExitDialog />);

    expect(screen.queryByRole("header", { name: title })).not.toBeOnTheScreen();
  });

  it("offers to send a report once after an unexpected exit", async () => {
    markSessionRunning();
    recordPreviousSessionExit();

    await render(<UnexpectedExitDialog />);

    expect(screen.getByRole("header", { name: title })).toBeOnTheScreen();
    expect(hasPendingExitDialog()).toBe(false);
  });

  it("sends the report", async () => {
    markSessionRunning();
    recordPreviousSessionExit();
    await render(<UnexpectedExitDialog />);

    await fireEvent.press(screen.getByRole("button", { name: "Envoyer un rapport" }));

    expect(Linking.openURL).toHaveBeenCalledWith(
      expect.stringContaining(encodeURIComponent("Unexpected exit while in foreground")),
    );
    expect(screen.queryByRole("header", { name: title })).not.toBeOnTheScreen();
  });

  it("closes without sending", async () => {
    markSessionRunning();
    recordPreviousSessionExit();
    await render(<UnexpectedExitDialog />);

    await fireEvent.press(screen.getByRole("button", { name: "Plus tard" }));

    expect(Linking.openURL).not.toHaveBeenCalled();
    expect(screen.queryByRole("header", { name: title })).not.toBeOnTheScreen();
  });
});
