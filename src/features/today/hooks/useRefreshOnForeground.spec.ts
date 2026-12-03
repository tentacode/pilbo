import { renderHook } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";

import { useRefreshOnForeground } from "./useRefreshOnForeground";

describe("useRefreshOnForeground", () => {
  afterEach(() => jest.restoreAllMocks());

  it("refreshes only when the app comes back to the foreground", async () => {
    const listeners: ((state: AppStateStatus) => void)[] = [];
    jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
      listeners.push(listener);
      return { remove: jest.fn() };
    });
    const refresh = jest.fn();
    await renderHook(() => useRefreshOnForeground(refresh));

    listeners.forEach((listener) => listener("background"));
    expect(refresh).not.toHaveBeenCalled();

    listeners.forEach((listener) => listener("active"));
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
