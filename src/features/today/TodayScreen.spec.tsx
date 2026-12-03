import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { sql } from "drizzle-orm";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { router } from "expo-router";

import type { IntakeLogStatus } from "@/domain/intakeLog";

import { insertMed } from "@/features/pillbox/queries/insertMed";
import { saveStock } from "@/features/stocks/queries/saveStock";
import { findMedId } from "@/features/stocks/queries/testStocks";
import { useLowStockNoticeStore } from "@/features/stocks/store/lowStockNoticeStore";
import { intakeLogTable, intakeTable, medLogTable } from "@/shared/database/schema";
import { createTestDatabase } from "@/shared/database/testDatabase";
import { renderInEnglish } from "@/shared/i18n/testHelpers";
import { useTabResetStore } from "@/shared/navigation/tabResetStore";
import type { Database } from "@/shared/database/types";

import { TodayScreen } from "./TodayScreen";

let mockDatabase: Database;
let mockPermissionGranted = true;

jest.mock("@/shared/database/database", () => ({
  get database() {
    return mockDatabase;
  },
  subscribeToDatabaseChanges: () => () => {},
}));
jest.mock("@/features/notifications/notifications", () => ({
  getPermissionStatus: () => Promise.resolve(mockPermissionGranted ? "granted" : "denied"),
}));
jest.mock("@/features/notifications/rescheduleReminders", () => ({
  rescheduleReminders: jest.fn(() => Promise.resolve()),
}));
jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  return {
    router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn() },
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
    useNavigation: () => ({
      getState: () => undefined,
      dispatch: jest.fn(),
      getParent: () => undefined,
    }),
  };
});

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={safeAreaMetrics}>{children}</SafeAreaProvider>;
}

function logIntakeOn(localDate: string, hour: number, status: IntakeLogStatus, createdAt: string) {
  const { id, minute } = mockDatabase.get<{ id: string; minute: number }>(sql`
    SELECT ${intakeTable.id} AS id, ${intakeTable.minute} AS minute
    FROM ${intakeTable}
    WHERE ${intakeTable.hour} = ${hour}
  `);
  mockDatabase
    .insert(intakeLogTable)
    .values({
      intakeId: id,
      expectedIntakeAt: `${localDate}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      createdAt: `${localDate}T${createdAt}`,
      status,
    })
    .run();
}

function logIntakes(hours: number[], status: IntakeLogStatus) {
  const intakes = mockDatabase.all<{ id: string; hour: number; minute: number }>(sql`
    SELECT ${intakeTable.id} AS id, ${intakeTable.hour} AS hour, ${intakeTable.minute} AS minute
    FROM ${intakeTable}
  `);
  for (const { id, hour, minute } of intakes.filter(({ hour }) => hours.includes(hour))) {
    const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    mockDatabase
      .insert(intakeLogTable)
      .values({
        intakeId: id,
        expectedIntakeAt: `2026-10-04T${time}`,
        createdAt: `2026-10-04T${time}`,
        status,
      })
      .run();
  }
}

async function renderAt(hour: number, minute: number) {
  jest.setSystemTime(new Date(2026, 9, 4, hour, minute));
  await render(<TodayScreen />, { wrapper });
}

describe("TodayScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockDatabase = createTestDatabase();
    mockPermissionGranted = true;
    useLowStockNoticeStore.setState({ dismissedMedIds: [] });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the next intake then the later ones", async () => {
    await renderAt(7, 0);

    expect(screen.getByRole("header", { name: "Aujourd'hui" })).toBeOnTheScreen();
    expect(screen.getByText("4 oct. 2026")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Prochaine prise" })).toBeOnTheScreen();
    expect(screen.getByLabelText("08:20, Dans 1 heure 20 minutes")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Plus tard" })).toBeOnTheScreen();
    expect(screen.getByLabelText("12:20, À venir")).toBeOnTheScreen();
    expect(screen.getByLabelText("20:20, À venir")).toBeOnTheScreen();
    expect(screen.getByLabelText("22:00, À venir")).toBeOnTheScreen();
    expect(screen.queryByRole("header", { name: "Ensuite" })).not.toBeOnTheScreen();
  });

  it("shows the screen in English", async () => {
    jest.setSystemTime(new Date(2026, 9, 4, 13, 30));
    await renderInEnglish(<TodayScreen />, { wrapper });

    expect(screen.getByRole("header", { name: "Today" })).toBeOnTheScreen();
    expect(screen.getByText("Oct 4, 2026")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "2 late intakes" })).toBeOnTheScreen();
    expect(screen.getByLabelText("08:20, Late by 5 hours 10 minutes")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "After that" })).toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: "Take the 08:20 intake" })).not.toHaveLength(0);
  });

  it("shows a single late intake without a section title", async () => {
    await renderAt(9, 30);

    expect(screen.getByLabelText("08:20, En retard de 1 heure 10 minutes")).toBeOnTheScreen();
    expect(screen.queryByRole("header", { name: /en retard/ })).not.toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Ensuite" })).toBeOnTheScreen();
    expect(screen.getByLabelText("12:20, Dans 2 heures 50 minutes")).toBeOnTheScreen();
    expect(screen.queryByRole("header", { name: "Prochaine prise" })).not.toBeOnTheScreen();
    expect(screen.queryByRole("header", { name: "Plus tard" })).not.toBeOnTheScreen();
  });

  it("groups several late intakes under a title", async () => {
    await renderAt(13, 30);

    expect(screen.getByRole("header", { name: "2 prises en retard" })).toBeOnTheScreen();
    expect(screen.getByLabelText("08:20, En retard de 5 heures 10 minutes")).toBeOnTheScreen();
    expect(screen.getByLabelText("12:20, En retard de 1 heure 10 minutes")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Ensuite" })).toBeOnTheScreen();
  });

  it("shows only the late intakes when every intake is late", async () => {
    await renderAt(23, 45);

    expect(screen.getByRole("header", { name: "4 prises en retard" })).toBeOnTheScreen();
    expect(screen.queryByRole("header", { name: "Ensuite" })).not.toBeOnTheScreen();
  });

  it("shows the empty state without intakes", async () => {
    mockDatabase = createTestDatabase({ seed: false });
    await renderAt(7, 0);

    expect(screen.getByRole("header", { name: "Rien à prendre aujourd'hui" })).toBeOnTheScreen();
    expect(screen.queryByText(/prise sur/)).not.toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Si besoin|au besoin/ })).not.toBeOnTheScreen();
    expect(screen.getByText("Une journée tranquille côté pilulier.")).toBeOnTheScreen();
  });

  it("shows the upcoming intake in the empty state", async () => {
    mockDatabase
      .update(intakeTable)
      .set({ days: ["tuesday"] })
      .run();
    await renderAt(7, 0);

    expect(
      screen.getByText("Une journée tranquille côté pilulier. Prochaine prise mardi à 08:20."),
    ).toBeOnTheScreen();
  });

  describe("other meds", () => {
    function takeParacetamolAt(takenAt: string) {
      mockDatabase
        .insert(medLogTable)
        .values({ medId: findMedId(mockDatabase, "Paracétamol", "500 mg"), takenAt })
        .run();
    }

    it("lists one card per free taking of the day, ordered by time", async () => {
      takeParacetamolAt("2026-10-04T15:40");
      takeParacetamolAt("2026-10-04T06:10");
      takeParacetamolAt("2026-10-03T09:00");
      await renderAt(17, 0);

      expect(screen.getByRole("header", { name: "Autres médicaments" })).toBeOnTheScreen();
      expect(screen.getAllByRole("button", { name: /^Paracétamol 500 mg/ }).map(nameOf)).toEqual([
        "Paracétamol 500 mg, Pris à 06:10",
        "Paracétamol 500 mg, Pris à 15:40",
      ]);
    });

    it("opens the free taking", async () => {
      takeParacetamolAt("2026-10-04T06:10");
      await renderAt(7, 0);

      await fireEvent.press(
        screen.getByRole("button", { name: "Paracétamol 500 mg, Pris à 06:10" }),
      );

      expect(router.push).toHaveBeenCalledWith({
        pathname: "/med-log",
        params: { medLogId: expect.any(String) },
      });
    });

    it("is hidden without free taking", async () => {
      await renderAt(7, 0);

      expect(screen.queryByRole("header", { name: "Autres médicaments" })).not.toBeOnTheScreen();
    });

    it("shows the free takings even without intakes", async () => {
      mockDatabase = createTestDatabase({ seed: false });
      const doliprane = insertMed(mockDatabase, {
        name: "Doliprane",
        strength: "1 g",
        detail: "",
        design: { shape: "round", colors: ["#FFFFFF", "#FFFFFF"], size: "medium" },
      });
      mockDatabase
        .insert(medLogTable)
        .values({ medId: doliprane.id, takenAt: "2026-10-04T06:10" })
        .run();
      await renderAt(7, 0);

      expect(screen.getByRole("header", { name: "Rien à prendre aujourd'hui" })).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Doliprane 1 g, Pris à 06:10" })).toBeOnTheScreen();
    });
  });

  describe("stock below zero", () => {
    it("warns and opens the meds tab", async () => {
      saveStock(mockDatabase, {
        medId: findMedId(mockDatabase, "Vitamine D", "400 UI"),
        quantity: 0,
        boxSize: 30,
        lowStockDays: 7,
      });
      await renderAt(8, 20);

      await fireEvent.press(screen.getByRole("button", { name: "Prendre la prise de 08:20" }));

      expect(screen.getByRole("header", { name: "Stock à mettre à jour" })).toBeOnTheScreen();
      expect(
        screen.getByText(
          "Le stock de Vitamine D 400 UI est passé sous zéro. Pensez à mettre à jour les quantités dans Médicaments.",
        ),
      ).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Voir le stock" }));

      expect(router.navigate).toHaveBeenCalledWith("/meds");
      expect(screen.queryByRole("header", { name: "Stock à mettre à jour" })).toBeNull();
    });
  });

  describe("low stock notice", () => {
    const NOTICE =
      "Stock bas. Le stock d’un de vos médicaments est trop bas, pensez à le renouveler.";

    it("opens the stocks when a stock is low", async () => {
      await renderAt(7, 0);

      await fireEvent.press(screen.getByRole("button", { name: NOTICE }));

      expect(router.navigate).toHaveBeenCalledWith("/meds");
    });

    it("is hidden without low stock", async () => {
      saveStock(mockDatabase, {
        medId: findMedId(mockDatabase, "Magnésium", "300 mg"),
        quantity: 200,
        boxSize: 100,
        lowStockDays: 7,
      });
      await renderAt(7, 0);

      expect(screen.queryByRole("button", { name: NOTICE })).toBeNull();
    });

    it("stays hidden once dismissed", async () => {
      await renderAt(7, 0);

      await fireEvent.press(screen.getByRole("button", { name: "Masquer l’alerte de stock bas" }));
      expect(screen.queryByRole("button", { name: NOTICE })).toBeNull();

      await screen.unmount();
      await renderAt(7, 0);
      expect(screen.queryByRole("button", { name: NOTICE })).toBeNull();
    });

    it("shows an empty stock when a low stock is at zero", async () => {
      saveStock(mockDatabase, {
        medId: findMedId(mockDatabase, "Magnésium", "300 mg"),
        quantity: 0,
        boxSize: 100,
        lowStockDays: 7,
      });
      await renderAt(7, 0);

      expect(
        screen.getByRole("button", {
          name: "Stock vide. Le stock d’un de vos médicaments est trop bas, pensez à le renouveler.",
        }),
      ).toBeOnTheScreen();
    });

    it("comes back when another stock gets low", async () => {
      await renderAt(7, 0);
      await fireEvent.press(screen.getByRole("button", { name: "Masquer l’alerte de stock bas" }));
      await screen.unmount();

      saveStock(mockDatabase, {
        medId: findMedId(mockDatabase, "Vitamine D", "400 UI"),
        quantity: 3,
        boxSize: 30,
        lowStockDays: 7,
      });
      await renderAt(7, 0);

      expect(
        screen.getByRole("button", {
          name: "Stock bas. Le stock de 2 de vos médicaments est trop bas, pensez à les renouveler.",
        }),
      ).toBeOnTheScreen();
    });
  });

  it("shows the handled intakes in the earlier section", async () => {
    logIntakes([8], "taken");
    logIntakes([12], "skipped");
    await renderAt(13, 0);

    expect(screen.getByRole("header", { name: "Déjà prise" })).toBeOnTheScreen();
    expect(screen.getByText("Pris à 08:20")).toBeOnTheScreen();
    expect(screen.getByText("Ignorée")).toBeOnTheScreen();
    expect(screen.queryByText(/en retard/)).not.toBeOnTheScreen();
  });

  it("shows a forgotten intake as not taken in the earlier section", async () => {
    logIntakes([20], "missed");
    await renderAt(13, 0);

    expect(screen.getByRole("header", { name: "Déjà prise" })).toBeOnTheScreen();
    expect(screen.getByText("Non prise")).toBeOnTheScreen();
    expect(
      screen.queryByRole("button", { name: "Prendre la prise de 20:20" }),
    ).not.toBeOnTheScreen();
  });

  it("shows the done state above the earlier section when everything is handled", async () => {
    logIntakes([8, 12, 20, 22], "taken");
    await renderAt(23, 0);

    expect(screen.getByRole("header", { name: "C'est tout pour aujourd'hui" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Déjà prise" })).toBeOnTheScreen();
    expect(screen.queryByRole("header", { name: "Prochaine prise" })).not.toBeOnTheScreen();
  });

  it("moves a taken intake to the earlier section", async () => {
    await renderAt(21, 0);

    await fireEvent.press(screen.getByRole("button", { name: "Prendre la prise de 22:00" }));

    expect(screen.getByRole("header", { name: "Déjà prise" })).toBeOnTheScreen();
    expect(screen.getByText("Pris à 21:00")).toBeOnTheScreen();
    expect(
      screen.queryByRole("button", { name: "Prendre la prise de 22:00" }),
    ).not.toBeOnTheScreen();
  });

  it("shows the disabled reminders notice without the notification permission", async () => {
    mockPermissionGranted = false;
    await renderAt(7, 0);

    expect(
      await screen.findByRole("header", { name: "Les rappels sont désactivés" }),
    ).toBeOnTheScreen();
  });

  it("hides the notice with the notification permission", async () => {
    await renderAt(7, 0);

    expect(
      screen.queryByRole("header", { name: "Les rappels sont désactivés" }),
    ).not.toBeOnTheScreen();
  });

  describe("past days", () => {
    const PREVIOUS_DAY = "Jour précédent : samedi 3 octobre";

    function logYesterday() {
      logIntakeOn("2026-10-03", 8, "taken", "08:25");
      logIntakeOn("2026-10-03", 12, "taken", "14:00");
      logIntakeOn("2026-10-03", 20, "skipped", "20:30");
      mockDatabase
        .insert(medLogTable)
        .values({
          medId: findMedId(mockDatabase, "Paracétamol", "500 mg"),
          takenAt: "2026-10-03T15:40",
        })
        .run();
    }

    it("shows yesterday in read only, with the status of each intake", async () => {
      logYesterday();
      await renderAt(10, 0);

      await fireEvent.press(screen.getByRole("button", { name: PREVIOUS_DAY }));

      expect(screen.getByRole("header", { name: "Hier" })).toBeOnTheScreen();
      expect(screen.getByText("3 oct. 2026")).toBeOnTheScreen();
      expect(screen.getByRole("header", { name: "Prises prévues" })).toBeOnTheScreen();
      expect(screen.getByLabelText(/^08:20, Pris à 08:25/)).toBeOnTheScreen();
      expect(screen.getByLabelText(/^12:20, Pris en retard à 14:00/)).toBeOnTheScreen();
      expect(screen.getByLabelText(/^20:20, Ignorée/)).toBeOnTheScreen();
      expect(screen.getByLabelText("22:00, Non prise")).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: /Prendre|Pas pris/ })).not.toBeOnTheScreen();
    });

    it("shows the free takings of that day", async () => {
      logYesterday();
      await renderAt(10, 0);

      await fireEvent.press(screen.getByRole("button", { name: PREVIOUS_DAY }));

      expect(screen.getByRole("header", { name: "Autres médicaments" })).toBeOnTheScreen();
      expect(
        screen.getByRole("button", { name: "Paracétamol 500 mg, Pris à 15:40" }),
      ).toBeOnTheScreen();
    });

    it("shows neither notices nor the other meds on a past day without them", async () => {
      mockPermissionGranted = false;
      await renderAt(10, 0);

      await fireEvent.press(screen.getByRole("button", { name: PREVIOUS_DAY }));

      expect(screen.queryByText("Les rappels sont désactivés")).not.toBeOnTheScreen();
      expect(screen.queryByRole("header", { name: "Autres médicaments" })).not.toBeOnTheScreen();
    });

    it("shows a simple empty state on a past day without planned intake", async () => {
      mockDatabase
        .update(intakeTable)
        .set({ days: ["sunday"] })
        .run();
      await renderAt(10, 0);

      await fireEvent.press(screen.getByRole("button", { name: PREVIOUS_DAY }));

      expect(screen.getByText("Aucune prise prévue ce jour-là.")).toBeOnTheScreen();
      expect(screen.queryByRole("header", { name: "Prises prévues" })).not.toBeOnTheScreen();
    });

    it("goes back to today", async () => {
      await renderAt(10, 0);
      await fireEvent.press(screen.getByRole("button", { name: PREVIOUS_DAY }));
      await fireEvent.press(
        screen.getByRole("button", { name: "Jour précédent : vendredi 2 octobre" }),
      );

      expect(screen.getByRole("header", { name: "Avant-hier" })).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Revenir à aujourd'hui" }));

      expect(screen.getByRole("header", { name: "Aujourd'hui" })).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Prendre la prise de 08:20" })).toBeOnTheScreen();
    });

    it("goes back to today when the tab is reset", async () => {
      await renderAt(10, 0);
      await fireEvent.press(screen.getByRole("button", { name: PREVIOUS_DAY }));

      await act(() => useTabResetStore.getState().requestTabReset("today"));

      expect(screen.getByRole("header", { name: "Aujourd'hui" })).toBeOnTheScreen();
    });

    it("opens the calendar", async () => {
      await renderAt(10, 0);

      await fireEvent.press(screen.getByRole("button", { name: "Calendrier" }));

      expect(router.push).toHaveBeenCalledWith("/today/calendar");
    });
  });
});

function nameOf(element: { props: { accessibilityLabel?: string } }): string | undefined {
  return element.props.accessibilityLabel;
}
