import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { type ReactNode, useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { clearDatabase } from "@/shared/database/clearDatabase";
import { createTestDatabase } from "@/shared/database/testDatabase";
import type { Database } from "@/shared/database/types";
import { i18n } from "@/shared/i18n/i18n";

import { useSettingsStore } from "@/features/settings/store/settingsStore";

import { IntakeDraftProvider, useIntakeDraft } from "./hooks/useIntakeDraft";
import { NewIntakeMedsScreen } from "./NewIntakeMedsScreen";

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
    router: { push: jest.fn() },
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

function renderScreen() {
  return render(<NewIntakeMedsScreen />, { wrapper });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockDatabase = createTestDatabase();
  useSettingsStore.setState({ defaultReminderIntervalMinutes: 10, defaultReminderSound: "beep" });
});

describe("NewIntakeMedsScreen", () => {
  it("asks which meds, at step 1 of 3, without footer before a choice", async () => {
    await renderScreen();

    expect(screen.getByText("Étape 1 sur 3")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Quels médicaments ?" })).toBeOnTheScreen();
    expect(screen.getByRole("checkbox", { name: /^Magnésium 300 mg/ })).not.toBeChecked();
    expect(screen.queryByRole("button", { name: /^Continuer/ })).not.toBeOnTheScreen();
  });

  it("checks meds, shows their quantity and continues", async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole("checkbox", { name: /^Magnésium 300 mg/ }));
    await fireEvent.press(
      screen.getByRole("button", { name: "Ajouter un comprimé de Magnésium 300 mg" }),
    );
    await fireEvent.press(screen.getByRole("checkbox", { name: /^Mélatonine/ }));

    expect(screen.getByRole("checkbox", { name: /^Magnésium 300 mg/ })).toBeChecked();
    expect(screen.getAllByText("Combien ?")).toHaveLength(2);
    expect(draftActions.draft.medQuantities.map(({ quantity }) => quantity).sort()).toEqual([1, 2]);

    await fireEvent.press(screen.getByRole("button", { name: "Continuer avec 2 médicaments" }));
    expect(router.push).toHaveBeenCalledWith("/new-intake/schedule");
  });

  it("unchecks a med", async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole("checkbox", { name: /^Magnésium 300 mg/ }));

    await fireEvent.press(screen.getByRole("checkbox", { name: /^Magnésium 300 mg/ }));

    expect(screen.queryByText("Combien ?")).not.toBeOnTheScreen();
    expect(draftActions.draft.medQuantities).toEqual([]);
  });

  it("opens the new med form", async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Nouveau médicament" }));

    expect(router.push).toHaveBeenCalledWith("/new-intake/med");
  });

  it("shows the empty state without any med", async () => {
    clearDatabase(mockDatabase);
    await renderScreen();

    expect(
      screen.getByRole("header", { name: "Aucun médicament pour l'instant" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Étape 1 sur 3")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Nouveau médicament" }));
    expect(router.push).toHaveBeenCalledWith("/new-intake/med");
  });

  it("closes directly without choice, and asks before discarding a choice", async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Pilulier" }));
    expect(mockPreventRemove.isPrevented).toBe(false);
    expect(mockParentNavigation.goBack).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole("checkbox", { name: /^Magnésium 300 mg/ }));
    expect(mockPreventRemove.isPrevented).toBe(true);
    expect(mockParentNavigation.setOptions).toHaveBeenLastCalledWith({ gestureEnabled: false });
    await act(() => mockPreventRemove.callback?.({ data: { action: { type: "GO_BACK" } } }));
    expect(
      screen.getByRole("header", { name: "Abandonner les modifications ?" }),
    ).toBeOnTheScreen();
  });

  it("is translated in English", async () => {
    await i18n.changeLanguage("en");
    await renderScreen();
    await fireEvent.press(screen.getByRole("checkbox", { name: /^Magnésium 300 mg/ }));

    expect(screen.getByRole("header", { name: "Which medications?" })).toBeOnTheScreen();
    expect(screen.getByText("Step 1 of 3")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Continue with 1 medication" })).toBeOnTheScreen();
  });
});
