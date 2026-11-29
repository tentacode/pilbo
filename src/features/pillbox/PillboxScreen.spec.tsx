import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { createTestDatabase } from "@/shared/database/testDatabase";
import type { Database } from "@/shared/database/types";
import { renderInEnglish } from "@/shared/i18n/testHelpers";

import { PillboxScreen } from "./PillboxScreen";
import { getAllIntakes } from "./queries/getAllIntakes";
import { saveIntake } from "./queries/saveIntake";

let mockDatabase: Database;

jest.mock("@/shared/database/database", () => ({
  get database() {
    return mockDatabase;
  },
}));
jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  return {
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
    router: { push: jest.fn() },
  };
});

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={safeAreaMetrics}>{children}</SafeAreaProvider>;
}

describe("PillboxScreen", () => {
  it("shows the empty state when there is no intake", async () => {
    mockDatabase = createTestDatabase({ seed: false });

    await render(<PillboxScreen />, { wrapper });

    expect(screen.getByRole("header", { name: "Votre pilulier est vide" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Créer une prise" })).toBeOnTheScreen();
  });

  it("opens a new intake from the empty state", async () => {
    mockDatabase = createTestDatabase({ seed: false });
    await render(<PillboxScreen />, { wrapper });

    await fireEvent.press(screen.getByRole("button", { name: "Créer une prise" }));

    expect(router.push).toHaveBeenCalledWith("/new-intake");
  });

  it("shows the intakes when the pillbox is not empty", async () => {
    mockDatabase = createTestDatabase();

    await render(<PillboxScreen />, { wrapper });

    expect(screen.queryByRole("header", { name: "Votre pilulier est vide" })).not.toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /^08:20/ })).toBeOnTheScreen();
  });

  it("lists the ended intakes in their own section", async () => {
    mockDatabase = createTestDatabase();
    const [morning] = getAllIntakes(mockDatabase);
    saveIntake(
      mockDatabase,
      {
        ...morning,
        endsOn: "2026-01-01",
        medQuantities: morning.medQuantities.map(({ med, quantity }) => ({
          medId: med.id,
          quantity,
        })),
      },
      new Date(2026, 0, 1),
    );

    await render(<PillboxScreen />, { wrapper });

    expect(screen.getByRole("header", { name: "Terminées" })).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: /^08:20.*Jusqu'au jeudi 1er janvier/ }),
    ).toBeOnTheScreen();
  });

  it("opens a new intake from the header", async () => {
    mockDatabase = createTestDatabase();
    await render(<PillboxScreen />, { wrapper });

    await fireEvent.press(screen.getByRole("button", { name: "Nouvelle prise" }));

    expect(router.push).toHaveBeenCalledWith("/new-intake");
  });

  it("opens an intake with its identifier", async () => {
    mockDatabase = createTestDatabase();
    const [morning] = getAllIntakes(mockDatabase);
    await render(<PillboxScreen />, { wrapper });

    await fireEvent.press(screen.getByRole("button", { name: /^08:20/ }));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/intake",
      params: { intakeId: morning.id },
    });
  });

  it("is translated in English", async () => {
    await renderInEnglish(<PillboxScreen />, { wrapper });

    expect(screen.getByRole("header", { name: "Pillbox" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "New intake" })).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: /^08:20\. .*, reminder every 10 minutes\./ }),
    ).toBeOnTheScreen();
  });
});
