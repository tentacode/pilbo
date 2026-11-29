import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { type ReactNode, useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { createTestDatabase } from "@/shared/database/testDatabase";
import type { Database } from "@/shared/database/types";

import { rescheduleReminders } from "@/features/notifications/rescheduleReminders";

import { useSettingsStore } from "@/features/settings/store/settingsStore";

import { IntakeDraftProvider, useIntakeDraft } from "./hooks/useIntakeDraft";
import { getAllIntakes } from "./queries/getAllIntakes";
import { getAllMeds } from "./queries/getAllMeds";
import { NewIntakeReviewScreen } from "./NewIntakeReviewScreen";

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
jest.mock("@/features/notifications/rescheduleReminders", () => ({
  rescheduleReminders: jest.fn(() => Promise.resolve()),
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
  await render(<NewIntakeReviewScreen />, { wrapper });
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

describe("NewIntakeReviewScreen", () => {
  it("shows the preview of the intake and the options, at step 3 of 3", async () => {
    await renderScreen();
    await act(() => draftActions.setEndsOn("2099-12-31"));

    expect(screen.getByText("Étape 3 sur 3")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Tout est bon ?" })).toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        "08:00. Tous les jours, rappel toutes les 10 minutes. Jusqu'au jeudi 31 décembre 2099. " +
          "Magnésium 300 mg, quantité 2",
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Options, Facultatif" })).toBeOnTheScreen();
    expect(
      screen.queryByText("Déjà réglées pour vous. Modifiables à tout moment."),
    ).not.toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "10 minutes" })).toBeSelected();
    expect(screen.getByRole("button", { name: "Son : Beep Boop Beep Boop" })).toBeOnTheScreen();
  });

  it("creates the intake, reschedules the reminders and closes the modal", async () => {
    await renderScreen();
    const intakeCount = getAllIntakes(mockDatabase).length;

    await fireEvent.press(screen.getByRole("radio", { name: "30 minutes" }));
    await fireEvent.press(screen.getByRole("button", { name: "Créer la prise" }));

    const intakes = getAllIntakes(mockDatabase);
    expect(intakes).toHaveLength(intakeCount + 1);
    expect(
      intakes.find(({ reminderIntervalMinutes }) => reminderIntervalMinutes === 30),
    ).toMatchObject({
      time: { hour: 8, minute: 0 },
      medQuantities: [expect.objectContaining({ quantity: 2 })],
    });
    expect(rescheduleReminders).toHaveBeenCalled();
    expect(mockParentNavigation.goBack).toHaveBeenCalledTimes(1);
  });

  it("opens the sound picker", async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Son : Beep Boop Beep Boop" }));

    expect(router.push).toHaveBeenCalledWith("/new-intake/sound");
  });
});
