import { render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { clearErrorLog, getErrorLogEntries } from "@/shared/error-log/utils/errorLogStorage";

import { ErrorBoundary } from "./ErrorBoundary";

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={safeAreaMetrics}>{children}</SafeAreaProvider>;
}

describe("ErrorBoundary", () => {
  beforeEach(() => {
    clearErrorLog();
  });

  it("records the render error and offers to send the report", async () => {
    const error = new Error("Render failed");
    const retry = () => Promise.resolve();

    const { rerender } = await render(<ErrorBoundary error={error} retry={retry} />, { wrapper });
    await rerender(<ErrorBoundary error={error} retry={retry} />);

    expect(getErrorLogEntries()).toEqual([
      expect.objectContaining({ type: "render", message: "Error: Render failed" }),
    ]);
    expect(screen.getByRole("button", { name: "Envoyer un rapport" })).toBeOnTheScreen();
  });

  it("records once the same error thrown again by a new render", async () => {
    const retry = () => Promise.resolve();
    const firstError = new Error("Thrown again");
    const secondError = new Error("Thrown again");
    secondError.stack = firstError.stack;

    const { rerender } = await render(<ErrorBoundary error={firstError} retry={retry} />, {
      wrapper,
    });
    await rerender(<ErrorBoundary error={secondError} retry={retry} />);

    expect(getErrorLogEntries()).toHaveLength(1);
  });

  it("records a different error", async () => {
    const retry = () => Promise.resolve();

    const { rerender } = await render(<ErrorBoundary error={new Error("First")} retry={retry} />, {
      wrapper,
    });
    await rerender(<ErrorBoundary error={new Error("Second")} retry={retry} />);

    expect(getErrorLogEntries()).toHaveLength(2);
  });
});
