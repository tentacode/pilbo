import { getDeviceContext } from "./deviceContext";

jest.mock("expo-device", () => ({
  osName: "samsung/c2seea/c2s:13/TP1A.220624.014/N985FXXU8HWHB:user/release-keys",
  osVersion: "13",
  modelName: "SM-N985F",
}));

describe("getDeviceContext on Android", () => {
  it("names the system Android instead of the build fingerprint", () => {
    expect(getDeviceContext()).toMatchObject({ system: "Android 13", model: "SM-N985F" });
  });
});
