import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { type ReactNode, useEffect } from "react";
import { ActionSheetIOS } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { rescheduleReminders } from "@/features/notifications/rescheduleReminders";
import { WEEKDAYS } from "@/domain/intake";
import { createTestDatabase } from "@/shared/database/testDatabase";
import type { Database } from "@/shared/database/types";
import { i18n } from "@/shared/i18n/i18n";

import { useSettingsStore } from "@/features/settings/store/settingsStore";

import { IntakeDraftProvider, useIntakeDraft } from "./hooks/useIntakeDraft";
import { IntakeEditScreen } from "./IntakeEditScreen";
import { getAllIntakes } from "./queries/getAllIntakes";
import { getAllMeds } from "./queries/getAllMeds";
import { getIntakeById } from "./queries/getIntakeById";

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

function DraftActionsSpy({ onDraft }: { onDraft: (value: typeof draftActions) => void }) {
  const value = useIntakeDraft();
  useEffect(() => {
    onDraft(value);
  });
  return null;
}

function renderScreen(intakeId?: string) {
  function wrapper({ children }: { children: ReactNode }) {
    return (
      <SafeAreaProvider initialMetrics={safeAreaMetrics}>
        <IntakeDraftProvider intakeId={intakeId}>
          <DraftActionsSpy
            onDraft={(value) => {
              draftActions = value;
            }}
          />
          {children}
        </IntakeDraftProvider>
      </SafeAreaProvider>
    );
  }
  return render(<IntakeEditScreen />, { wrapper });
}

async function chooseRhythm(name: RegExp) {
  await fireEvent.press(screen.getByHintText("Ouvre le choix du rythme"));
  await fireEvent.press(screen.getByRole("radio", { name }));
}

beforeEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  mockDatabase = createTestDatabase();
  useSettingsStore.setState({ defaultReminderIntervalMinutes: 10, defaultReminderSound: "beep" });
});

describe("IntakeEditScreen", () => {
  describe("new intake", () => {
    it("starts at 08:00, every day, reminded every 10 minutes, without med", async () => {
      await renderScreen();

      expect(screen.getByRole("header", { name: "Nouvelle prise" })).toBeOnTheScreen();
      expect(screen.getByTestId("date-picker").props.modifiers).toContainEqual({
        accessibilityLabel: "Heure : 08:00",
      });
      expect(screen.getByRole("button", { name: "Tous les jours" })).toBeOnTheScreen();
      expect(screen.queryByText("Prochaine : aujourd'hui")).not.toBeOnTheScreen();
      expect(
        screen.getByRole("button", { name: "Jusqu'à quand ? Pas de date de fin" }),
      ).toBeOnTheScreen();
      expect(screen.getByRole("radio", { name: "10 minutes" })).toBeSelected();
      expect(screen.queryByRole("button", { name: "Supprimer cette prise" })).not.toBeOnTheScreen();
    });

    it("uses the default reminder interval from the settings", async () => {
      useSettingsStore.setState({ defaultReminderIntervalMinutes: 30 });

      await renderScreen();

      expect(screen.getByRole("radio", { name: "30 minutes" })).toBeSelected();
    });

    it("uses the default reminder sound from the settings", async () => {
      useSettingsStore.setState({ defaultReminderSound: "chime" });

      await renderScreen();

      expect(screen.getByRole("button", { name: "Son : Sonnette" })).toBeOnTheScreen();
    });

    it("opens the sound picker", async () => {
      await renderScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Son : Beep Boop Beep Boop" }));

      expect(router.push).toHaveBeenCalledWith("/intake/sound");
    });

    it("opens the med picker when there are meds", async () => {
      await renderScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Ajouter un médicament" }));

      expect(router.push).toHaveBeenCalledWith("/intake/med-picker");
    });

    it("opens the new med form directly when there is no med", async () => {
      mockDatabase = createTestDatabase({ seed: false });
      await renderScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Ajouter un médicament" }));

      expect(router.push).toHaveBeenCalledWith("/intake/med");
    });

    it("refuses to save without med", async () => {
      await renderScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Enregistrer" }));

      expect(screen.getByRole("header", { name: "Il manque un médicament" })).toBeOnTheScreen();
      expect(getAllIntakes(mockDatabase)).toHaveLength(6);
      expect(mockParentNavigation.goBack).not.toHaveBeenCalled();
    });

    it("saves the intake, reschedules the reminders and closes", async () => {
      const paracetamol = getAllMeds(mockDatabase).find(({ name }) => name === "Paracétamol");
      if (paracetamol === undefined) {
        throw new Error("Missing Paracétamol");
      }
      await renderScreen();
      await act(() => draftActions.addMed(paracetamol));

      await fireEvent(screen.getByTestId("date-picker"), "dateChange", timeAt(21, 15));
      await fireEvent.press(screen.getByRole("radio", { name: "15 minutes" }));
      await fireEvent.press(screen.getByRole("button", { name: "Enregistrer" }));

      const created = getAllIntakes(mockDatabase).find(({ time }) => time.hour === 21);
      expect(created).toMatchObject({
        time: { hour: 21, minute: 15 },
        reminderIntervalMinutes: 15,
        medQuantities: [{ med: paracetamol, quantity: 1 }],
      });
      expect(rescheduleReminders).toHaveBeenCalledWith(mockDatabase, expect.any(Date));
      expect(mockParentNavigation.goBack).toHaveBeenCalledTimes(1);
    });
  });

  describe("existing intake", () => {
    it("shows the intake time in the title", async () => {
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      expect(screen.getByRole("header", { name: "Prise de 08:20" })).toBeOnTheScreen();
    });

    it("keeps its own reminder interval", async () => {
      useSettingsStore.setState({ defaultReminderIntervalMinutes: 30 });
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      expect(screen.getByRole("radio", { name: "10 minutes" })).toBeSelected();
    });

    it("keeps its own sound", async () => {
      useSettingsStore.setState({ defaultReminderSound: "chime" });
      const night = getAllIntakes(mockDatabase)[5];
      await renderScreen(night.id);

      expect(screen.getByRole("button", { name: "Son : Nocturne" })).toBeOnTheScreen();
    });

    it("saves a new sound", async () => {
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      await act(() => draftActions.setSound("drop"));
      expect(screen.getByRole("button", { name: "Son : Glissade" })).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole("button", { name: "Enregistrer" }));

      expect(getIntakeById(mockDatabase, morning.id)?.sound).toBe("drop");
    });

    it("updates the quantities and the days in place", async () => {
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      await fireEvent.press(
        screen.getByRole("button", { name: "Ajouter un comprimé de Magnésium 300 mg" }),
      );
      await chooseRhythm(/^Certains jours/);
      expect(router.push).toHaveBeenCalledWith("/intake/recurrence");
      await act(() => draftActions.toggleDay("sunday"));
      expect(
        screen.getByText("Lundi, mardi, mercredi, jeudi, vendredi et samedi"),
      ).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole("button", { name: "Enregistrer" }));

      const updated = getIntakeById(mockDatabase, morning.id);
      expect(updated?.days).not.toContain("sunday");
      expect(updated?.days).toHaveLength(6);
      expect(updated?.medQuantities.find(({ med }) => med.name === "Magnésium")?.quantity).toBe(2);
    });

    it("removes a med with the trash at quantity 1", async () => {
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      await fireEvent.press(
        screen.getByRole("button", { name: "Retirer Vitamine D 400 UI de la prise" }),
      );

      expect(screen.queryByText("Vitamine D")).not.toBeOnTheScreen();
    });

    it("refuses to save a custom recurrence without any day", async () => {
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      await chooseRhythm(/^Certains jours/);
      for (const day of WEEKDAYS) {
        await act(() => draftActions.toggleDay(day));
      }
      await fireEvent.press(screen.getByRole("button", { name: "Enregistrer" }));

      expect(screen.getByRole("header", { name: "Il manque un jour" })).toBeOnTheScreen();
    });

    it("saves a monthly recurrence and shows the next intake", async () => {
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      await chooseRhythm(/^Un jour par mois/);
      expect(router.push).toHaveBeenCalledWith("/intake/recurrence");
      await act(() => draftActions.setStartsOn("2099-03-31"));
      await act(() => draftActions.setInterval(2));

      expect(screen.getByText("Le 31, un mois sur deux")).toBeOnTheScreen();
      expect(screen.getByText("Prochaine : mardi 31 mars 2099")).toBeOnTheScreen();
      await fireEvent.press(
        screen.getByRole("button", {
          name: "Le 31, un mois sur deux. Prochaine : mardi 31 mars 2099",
        }),
      );
      expect(screen.getByRole("radio", { name: /^Un jour par mois/ })).toBeChecked();
      await fireEvent.press(screen.getByRole("radio", { name: /^Un jour par mois/ }));
      expect(router.push).toHaveBeenLastCalledWith("/intake/recurrence");
      await fireEvent.press(screen.getByRole("button", { name: "Enregistrer" }));

      expect(getIntakeById(mockDatabase, morning.id)).toMatchObject({
        frequency: "monthly",
        interval: 2,
        startsOn: "2099-03-31",
      });
    });

    it("goes back to every day", async () => {
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      await chooseRhythm(/^Une semaine sur deux/);
      await chooseRhythm(/^Tous les jours/);

      expect(screen.queryByText(/Prochaine/)).not.toBeOnTheScreen();
      expect(mockPreventRemove.isPrevented).toBe(false);
    });

    it("saves an end date chosen in the calendar, and clears it", async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date(2026, 10, 2, 9, 0));
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      const endsOnButton = screen.getByRole("button", {
        name: "Jusqu'à quand ? Pas de date de fin",
      });
      await fireEvent.press(endsOnButton);
      expect(endsOnButton).toBeExpanded();
      await fireEvent.press(screen.getByRole("button", { name: "Samedi 14 novembre" }));

      expect(
        screen.getByRole("button", { name: "Jusqu'à quand ? Jusqu'au samedi 14 novembre" }),
      ).toBeOnTheScreen();
      expect(draftActions.draft.endsOn).toBe("2026-11-14");

      await fireEvent.press(screen.getByRole("button", { name: "Pas de date de fin" }));
      expect(draftActions.draft.endsOn).toBeNull();
      expect(screen.queryByRole("button", { name: "Samedi 14 novembre" })).not.toBeOnTheScreen();
      expect(endsOnButton).not.toBeExpanded();

      await fireEvent.press(endsOnButton);
      await fireEvent.press(screen.getByRole("button", { name: "Samedi 14 novembre" }));
      await fireEvent.press(screen.getByRole("button", { name: "Enregistrer" }));
      expect(getIntakeById(mockDatabase, morning.id)?.endsOn).toBe("2026-11-14");
      jest.useRealTimers();
    });

    it("archives the intake after confirmation", async () => {
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);

      await fireEvent.press(screen.getByRole("button", { name: "Supprimer cette prise" }));
      expect(screen.getByRole("header", { name: "Supprimer cette prise ?" })).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole("button", { name: "Supprimer" }));

      expect(getIntakeById(mockDatabase, morning.id)).toBeUndefined();
      expect(rescheduleReminders).toHaveBeenCalled();
      expect(mockParentNavigation.goBack).toHaveBeenCalledTimes(1);
    });
  });

  describe("unsaved changes", () => {
    it("closes directly without change", async () => {
      await renderScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Annuler" }));

      expect(mockPreventRemove.isPrevented).toBe(false);
      expect(mockParentNavigation.goBack).toHaveBeenCalledTimes(1);
      expect(mockParentNavigation.setOptions).toHaveBeenLastCalledWith({ gestureEnabled: true });
    });

    it("blocks the swipe and asks before discarding the changes", async () => {
      await renderScreen();
      await fireEvent.press(screen.getByRole("radio", { name: "30 minutes" }));

      expect(mockPreventRemove.isPrevented).toBe(true);
      expect(mockParentNavigation.setOptions).toHaveBeenLastCalledWith({ gestureEnabled: false });

      const action = { type: "GO_BACK" };
      await act(() => mockPreventRemove.callback?.({ data: { action } }));
      expect(
        screen.getByRole("header", { name: "Abandonner les modifications ?" }),
      ).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Abandonner" }));
      expect(mockNavigation.dispatch).toHaveBeenCalledWith(action);
    });

    it("discards a custom recurrence with the intake changes", async () => {
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);
      await chooseRhythm(/^Une semaine sur deux/);

      expect(mockPreventRemove.isPrevented).toBe(true);
      await act(() => mockPreventRemove.callback?.({ data: { action: { type: "GO_BACK" } } }));
      await fireEvent.press(screen.getByRole("button", { name: "Abandonner" }));

      expect(getIntakeById(mockDatabase, morning.id)).toMatchObject({
        frequency: "daily",
        interval: 1,
      });
    });

    it("asks before discarding a new sound", async () => {
      await renderScreen();

      await act(() => draftActions.setSound("shire"));

      expect(mockPreventRemove.isPrevented).toBe(true);
    });

    it("keeps editing with continue", async () => {
      await renderScreen();
      await fireEvent.press(screen.getByRole("radio", { name: "30 minutes" }));
      await act(() => mockPreventRemove.callback?.({ data: { action: { type: "GO_BACK" } } }));

      await fireEvent.press(screen.getByRole("button", { name: "Continuer" }));

      expect(
        screen.queryByRole("header", { name: "Abandonner les modifications ?" }),
      ).not.toBeOnTheScreen();
      expect(mockNavigation.dispatch).not.toHaveBeenCalled();
    });
  });

  describe("med row actions", () => {
    const LITHIUM_ROW = "Magnésium 300 mg, Avec le repas";

    async function openMagnesiumActions(chosenButtonIndex: number) {
      const showActionSheet = jest
        .spyOn(ActionSheetIOS, "showActionSheetWithOptions")
        .mockImplementation((_options, callback) => callback(chosenButtonIndex));
      const [morning] = getAllIntakes(mockDatabase);
      await renderScreen(morning.id);
      await fireEvent.press(screen.getByRole("button", { name: LITHIUM_ROW }));
      return showActionSheet;
    }

    it("shows the actions of the med", async () => {
      const showActionSheet = await openMagnesiumActions(2);

      expect(showActionSheet).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Magnésium 300 mg",
          options: ["Modifier le médicament", "Retirer de la prise", "Annuler"],
          cancelButtonIndex: 2,
        }),
        expect.any(Function),
      );
      expect(screen.getByRole("button", { name: LITHIUM_ROW })).toBeOnTheScreen();
    });

    it("opens the med screen", async () => {
      const magnesiumId = getAllIntakes(mockDatabase)[0].medQuantities.find(
        ({ med }) => med.name === "Magnésium",
      )?.med.id;

      await openMagnesiumActions(0);

      expect(router.push).toHaveBeenCalledWith({
        pathname: "/intake/med",
        params: { medId: magnesiumId },
      });
    });

    it("removes the med from the intake", async () => {
      await openMagnesiumActions(1);

      expect(screen.queryByRole("button", { name: LITHIUM_ROW })).not.toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Vitamine D 400 UI" })).toBeOnTheScreen();
    });
  });

  it("is translated in English", async () => {
    await i18n.changeLanguage("en");
    await renderScreen();

    expect(screen.getByRole("header", { name: "New intake" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Rhythm" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Until when?" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Repeat the reminder every" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Save" })).toBeOnTheScreen();
  });
});

function timeAt(hour: number, minute: number): Date {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}
