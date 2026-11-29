import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { type ReactNode, useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { createTestDatabase } from "@/shared/database/testDatabase";
import type { Database } from "@/shared/database/types";

import { useSettingsStore } from "@/features/settings/store/settingsStore";

import { IntakeDraftProvider, useIntakeDraft } from "./hooks/useIntakeDraft";
import { getAllMeds } from "./queries/getAllMeds";
import { NewIntakeScheduleScreen } from "./NewIntakeScheduleScreen";
import { i18n } from "@/shared/i18n/i18n";

let mockDatabase: Database;
const mockParentNavigation = { goBack: jest.fn(), setOptions: jest.fn() };
const mockNavigation = { getParent: () => mockParentNavigation, dispatch: jest.fn() };
const mockPreventRemove: {
  isPrevented: boolean;
  callback?: (options: { data: { action: object } }) => void;
} = { isPrevented: false };

jest.mock("@/shared/database/database", () => ({
  get database() {
    return mockDatabase;
  },
}));
jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  return {
    router: { push: jest.fn(), back: jest.fn() },
    useNavigation: () => mockNavigation,
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});
jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: (
    isPrevented: boolean,
    callback: (options: { data: { action: object } }) => void,
  ) => {
    mockPreventRemove.isPrevented = isPrevented;
    mockPreventRemove.callback = callback;
  },
}));

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

let draftActions: ReturnType<typeof useIntakeDraft>;

function DraftActionsSpy() {
  const value = useIntakeDraft();
  useEffect(() => {
    draftActions = value;
  });
  return null;
}

function wrapper({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={safeAreaMetrics}>
      <IntakeDraftProvider>
        <DraftActionsSpy />
        {children}
      </IntakeDraftProvider>
    </SafeAreaProvider>
  );
}

async function renderScreen() {
  await render(<NewIntakeScheduleScreen />, { wrapper });
  const magnesium = getAllMeds(mockDatabase).find(({ name }) => name === "Magnésium");
  if (magnesium !== undefined) {
    await act(() => draftActions.addMed(magnesium, 2));
  }
}

beforeEach(() => {
  jest.clearAllMocks();
  mockDatabase = createTestDatabase();
  useSettingsStore.setState({ defaultReminderIntervalMinutes: 10, defaultReminderSound: "beep" });
});

describe("NewIntakeScheduleScreen", () => {
  it("asks when, at step 2 of 3, reminding the chosen meds", async () => {
    await renderScreen();

    expect(screen.getByText("Étape 2 sur 3")).toBeOnTheScreen();
    expect(screen.getByText("Magnésium 2 ×")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Quand les prenez-vous ?" })).toBeOnTheScreen();
    expect(screen.getByTestId("date-picker").props.modifiers).toContainEqual({
      accessibilityLabel: "Heure : 08:00",
    });
    expect(screen.getByRole("button", { name: "Tous les jours" })).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Jusqu'à quand ? Pas de date de fin" }),
    ).toBeOnTheScreen();
  });

  it("chooses a cycle in the rhythm sheet", async () => {
    await renderScreen();

    await fireEvent.press(screen.getByHintText("Ouvre le choix du rythme"));
    await fireEvent.press(screen.getByRole("radio", { name: /^Cycle/ }));

    expect(router.push).toHaveBeenCalledWith("/new-intake/recurrence");
    expect(screen.getByText("21 jours de prise, puis 7 jours de pause")).toBeOnTheScreen();
  });

  it("checks every day in the rhythm sheet when some days are the seven days", async () => {
    await renderScreen();
    await act(() => draftActions.setRhythm("someDays"));

    await fireEvent.press(screen.getByHintText("Ouvre le choix du rythme"));

    expect(screen.getByRole("radio", { name: "Tous les jours" })).toBeChecked();
    expect(screen.getByRole("radio", { name: /^Certains jours/ })).not.toBeChecked();
  });

  it("continues to the last step", async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Continuer" }));

    expect(router.push).toHaveBeenCalledWith("/new-intake/review");
  });

  it("continues in English, not as the discard dialog's keep editing", async () => {
    await i18n.changeLanguage("en");
    await renderScreen();

    expect(screen.getByRole("button", { name: "Continue" })).toBeOnTheScreen();
    await i18n.changeLanguage("fr");
  });

  it("refuses to continue without any day", async () => {
    await renderScreen();
    await act(() => draftActions.setRhythm("someDays"));
    for (const day of draftActions.draft.days) {
      await act(() => draftActions.toggleDay(day));
    }

    await fireEvent.press(screen.getByRole("button", { name: "Continuer" }));

    expect(screen.getByRole("header", { name: "Il manque un jour" })).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalledWith("/new-intake/review");
  });

  it("goes back to the meds", async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Retour" }));

    expect(router.back).toHaveBeenCalled();
    expect(mockParentNavigation.setOptions).not.toHaveBeenCalled();
  });
});
