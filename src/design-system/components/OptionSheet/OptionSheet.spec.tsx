import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { OptionSheet } from "./OptionSheet";

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={safeAreaMetrics}>{children}</SafeAreaProvider>;
}

async function renderOptionSheet() {
  const onSelect = jest.fn();
  const onRequestClose = jest.fn();
  await render(
    <OptionSheet
      isVisible
      title="Rythme"
      options={[
        { value: "everyDay", label: "Tous les jours" },
        {
          value: "cycle",
          label: "Cycle",
          example: "Ex. 20 jours, puis 5 jours de pause",
          hasDisclosure: true,
        },
      ]}
      selectedValue="everyDay"
      cancelLabel="Annuler"
      onSelect={onSelect}
      onRequestClose={onRequestClose}
    />,
    { wrapper },
  );
  return { onSelect, onRequestClose };
}

describe("OptionSheet", () => {
  it("shows the title as a header and the options as radios", async () => {
    await renderOptionSheet();

    expect(screen.getByRole("header", { name: "Rythme" })).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Tous les jours" })).toBeChecked();
    expect(
      screen.getByRole("radio", { name: "Cycle. Ex. 20 jours, puis 5 jours de pause" }),
    ).not.toBeChecked();
  });

  it("selects an option", async () => {
    const { onSelect } = await renderOptionSheet();

    await fireEvent.press(screen.getByRole("radio", { name: /Cycle/ }));

    expect(onSelect).toHaveBeenCalledWith("cycle");
  });

  it("closes with the cancel button", async () => {
    const { onRequestClose } = await renderOptionSheet();

    await fireEvent.press(screen.getByRole("button", { name: "Annuler" }));

    expect(onRequestClose).toHaveBeenCalled();
  });
});
