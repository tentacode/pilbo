import { fireEvent, render, screen } from "@testing-library/react-native";
import { Component, type ReactNode } from "react";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { clearBreadcrumbs, getBreadcrumbs } from "@/shared/error-log/utils/breadcrumbs";
import { simulateUnexpectedExit } from "@/shared/error-log/utils/nativeCrashCapture";

import { SimulateErrorRow } from "./SimulateErrorRow";

class TestErrorBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    return this.state.error ? <Text>{this.state.error.message}</Text> : this.props.children;
  }
}

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={safeAreaMetrics}>{children}</SafeAreaProvider>;
}

async function chooseSimulation(label: string) {
  await fireEvent.press(screen.getByRole("button", { name: "Simuler une erreur" }));
  await fireEvent.press(screen.getByRole("button", { name: label }));
}

describe("SimulateErrorRow", () => {
  const originalHandler = ErrorUtils.getGlobalHandler();
  const globalHandler = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    ErrorUtils.setGlobalHandler(globalHandler);
  });

  afterEach(() => {
    ErrorUtils.setGlobalHandler(originalHandler);
  });

  it("offers the simulations in an action sheet", async () => {
    await render(<SimulateErrorRow />, { wrapper });

    await fireEvent.press(screen.getByRole("button", { name: "Simuler une erreur" }));

    expect(screen.getByRole("header", { name: "Simuler une erreur" })).toBeOnTheScreen();
    for (const label of [
      "Erreur d’affichage",
      "Erreur dans un bouton",
      "Erreur non fatale",
      "Promesse rejetée",
      "Fermeture inattendue",
    ]) {
      expect(screen.getByRole("button", { name: label })).toBeOnTheScreen();
    }
  });

  it("throws a render error", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await render(
      <TestErrorBoundary>
        <SimulateErrorRow />
      </TestErrorBoundary>,
      { wrapper },
    );

    await chooseSimulation("Erreur d’affichage");

    expect(screen.getByText("Simulated render error from the settings screen")).toBeOnTheScreen();
  });

  it("throws an error from the button", async () => {
    await render(<SimulateErrorRow />, { wrapper });
    await fireEvent.press(screen.getByRole("button", { name: "Simuler une erreur" }));

    await expect(
      fireEvent.press(screen.getByRole("button", { name: "Erreur dans un bouton" })),
    ).rejects.toThrow("Simulated error from a button");
  });

  it("reports a non-fatal error to the global handler", async () => {
    await render(<SimulateErrorRow />, { wrapper });

    await chooseSimulation("Erreur non fatale");

    expect(globalHandler).toHaveBeenCalledWith(new Error("Simulated non-fatal error"), false);
  });

  it("closes the app unexpectedly", async () => {
    await render(<SimulateErrorRow />, { wrapper });

    await chooseSimulation("Fermeture inattendue");

    expect(simulateUnexpectedExit).toHaveBeenCalled();
  });

  it("records the simulation in the breadcrumbs", async () => {
    clearBreadcrumbs();
    await render(<SimulateErrorRow />, { wrapper });

    await chooseSimulation("Fermeture inattendue");

    expect(getBreadcrumbs().map(({ name }) => name)).toEqual(["debug:simulate-unexpected-exit"]);
  });
});
