import { fireEvent, render, screen } from "@testing-library/react-native";

import { StockQuantityStepper } from "./StockQuantityStepper";

async function renderStepper(quantity: number) {
  const onChange = jest.fn();
  await render(<StockQuantityStepper quantity={quantity} isLow={false} onChange={onChange} />);
  return onChange;
}

function button(name: string) {
  return screen.getByRole("button", { name });
}

describe("StockQuantityStepper", () => {
  it("shows the quantity with its unit and changes it by one", async () => {
    const onChange = await renderStepper(18);

    expect(screen.getByLabelText("Comprimés restants")).toHaveDisplayValue("18");
    expect(screen.getByText("comprimés", { includeHiddenElements: true })).toBeOnTheScreen();

    await fireEvent.press(button("Un comprimé de plus"));
    expect(onChange).toHaveBeenLastCalledWith(19);

    await fireEvent.press(button("Un comprimé de moins"));
    expect(onChange).toHaveBeenLastCalledWith(17);
  });

  it("disables the buttons at the bounds", async () => {
    await renderStepper(0);
    expect(button("Un comprimé de moins")).toBeDisabled();
    expect(button("Un comprimé de plus")).toBeEnabled();
  });

  it("disables the plus button at the maximum", async () => {
    await renderStepper(9999);
    expect(button("Un comprimé de plus")).toBeDisabled();
    expect(button("Un comprimé de moins")).toBeEnabled();
  });

  it("types a quantity with the keyboard", async () => {
    const onChange = await renderStepper(18);
    const input = screen.getByLabelText("Comprimés restants");

    await fireEvent(input, "focus");
    await fireEvent.changeText(input, "250");

    expect(onChange).toHaveBeenLastCalledWith(250);
  });
});
