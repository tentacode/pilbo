import { Linking, Share } from "react-native";

import { addBreadcrumb, clearBreadcrumbs } from "./breadcrumbs";
import { clearErrorLog } from "./errorLogStorage";
import { recordError } from "./recordError";
import { sendErrorReport } from "./sendErrorReport";

function openedMailBody() {
  const url = jest.mocked(Linking.openURL).mock.calls[0][0];
  return decodeURIComponent(url.split("&body=")[1]);
}

describe("sendErrorReport", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    clearErrorLog();
    clearBreadcrumbs();
  });

  it("opens a mail with the report and without health data", async () => {
    jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    addBreadcrumb("med-form:submit");
    recordError(
      "non-fatal",
      new Error('Failed query: insert into "med" ("name") values (?)\nparams: Doliprane'),
    );

    await sendErrorReport();

    const url = jest.mocked(Linking.openURL).mock.calls[0][0];
    expect(decodeURIComponent(url.split("&body=")[0])).toMatch(
      /^mailto:pilbo@tentacode\.dev\?subject=Rapport d'erreur Pilbo /,
    );
    expect(openedMailBody()).toContain('insert into "med" ("name") values (?)');
    expect(openedMailBody()).toContain("press med-form:submit");
    expect(openedMailBody()).not.toContain("Doliprane");
  });

  it("falls back to the share menu when no mail app opens", async () => {
    jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("No mail app"));
    const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });

    await sendErrorReport();

    expect(share).toHaveBeenCalledWith({
      title: expect.stringMatching(/^Rapport d'erreur Pilbo /),
      message: expect.stringContaining("Décrivez le problème"),
    });
  });
});
