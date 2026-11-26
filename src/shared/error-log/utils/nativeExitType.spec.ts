import { errorLogTypeOfNativeExit, isUserNativeExit } from "./nativeExitType";

describe("errorLogTypeOfNativeExit", () => {
  it.each([
    ["crash", "native-crash"],
    ["crash-native", "native-crash"],
    ["anr", "anr"],
    ["low-memory", "low-memory"],
  ])("converts %s to %s", (reason, type) => {
    expect(errorLogTypeOfNativeExit(reason)).toBe(type);
  });

  it("has no type for the other reasons", () => {
    expect(errorLogTypeOfNativeExit("user-requested")).toBeNull();
    expect(errorLogTypeOfNativeExit("signaled")).toBeNull();
  });
});

describe("isUserNativeExit", () => {
  it("recognizes the exits asked by the person", () => {
    expect(isUserNativeExit("user-requested")).toBe(true);
    expect(isUserNativeExit("user-stopped")).toBe(true);
    expect(isUserNativeExit("signaled")).toBe(false);
    expect(isUserNativeExit("crash")).toBe(false);
  });
});
