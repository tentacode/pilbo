import { act, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { resetFatalError, signalFatalError } from "../utils/fatalErrorSignal";
import { FatalErrorGate } from "./FatalErrorGate";

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={safeAreaMetrics}>{children}</SafeAreaProvider>;
}

describe("FatalErrorGate", () => {
  afterEach(() => {
    resetFatalError();
  });

  it("shows the app until a fatal error, then the error screen", async () => {
    await render(
      <FatalErrorGate>
        <Text>App content</Text>
      </FatalErrorGate>,
      { wrapper },
    );
    expect(screen.getByText("App content")).toBeOnTheScreen();

    await act(() => signalFatalError(new Error("Button crashed")));

    expect(screen.queryByText("App content")).not.toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Oups, petit contretemps" })).toBeOnTheScreen();
    expect(screen.getByText("Button crashed")).toBeOnTheScreen();
  });
});
