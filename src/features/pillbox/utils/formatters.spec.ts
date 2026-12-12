import { type Intake, WEEKDAYS } from "@/domain/intake";
import { i18n } from "@/shared/i18n/i18n";

import {
  formatColorName,
  formatColorTitle,
  formatDayInitials,
  formatDayName,
  formatIntakeAccessibilityLabel,
  formatIntakeSchedule,
  formatPillDescription,
  formatShapeName,
  formatSizeName,
} from "./formatters";

const t = i18n.getFixedT(null, "pillbox");

const intake: Intake = {
  id: "intake",
  time: { hour: 8, minute: 5 },
  days: ["monday", "wednesday"],
  frequency: "daily",
  interval: 1,
  startsOn: "2026-10-01",
  endsOn: null,
  cycleOnDays: null,
  cycleOffDays: null,
  reminderIntervalMinutes: 10,
  sound: "beep",
  medQuantities: [
    {
      med: {
        id: "lithium",
        name: "Lithium",
        strength: "250 mg",
        detail: "",
        design: { shape: "round", size: "small", colors: ["#FFFFFF", "#FFFFFF"] },
      },
      quantity: 2,
    },
  ],
};

describe("formatDayInitials", () => {
  it("returns the two letters of the day", () => {
    expect(formatDayInitials("monday", "fr")).toBe("Lu");
    expect(formatDayInitials("sunday", "fr")).toBe("Di");
    expect(formatDayInitials("thursday", "en")).toBe("Th");
  });
});

describe("formatDayName", () => {
  it("returns the capitalized day name", () => {
    expect(formatDayName("wednesday", "fr")).toBe("Mercredi");
    expect(formatDayName("wednesday", "en")).toBe("Wednesday");
  });
});

describe("formatIntakeSchedule", () => {
  it("shows the recurrence of a custom intake, without the reminder interval", () => {
    expect(formatIntakeSchedule(t, "fr", intake)).toBe("Lundi et mercredi");
  });

  it("shows every day", () => {
    const everyDay: Intake = {
      ...intake,
      days: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
    };

    expect(formatIntakeSchedule(t, "fr", everyDay)).toBe(
      "Tous les jours · rappel toutes les 10 min",
    );
  });

  it("is translated in English", async () => {
    await i18n.changeLanguage("en");

    expect(formatIntakeSchedule(t, "en", { ...intake, days: [...WEEKDAYS] })).toBe(
      "Every day · reminder every 10 min",
    );
  });
});

describe("formatIntakeAccessibilityLabel", () => {
  it("names the time, every day, the reminder and the meds", () => {
    expect(formatIntakeAccessibilityLabel(t, "fr", { ...intake, days: [...WEEKDAYS] }, null)).toBe(
      "08:05. Tous les jours, rappel toutes les 10 minutes. Lithium 250 mg, quantité 2",
    );
  });

  it("names the recurrence and the next intake of a custom intake", () => {
    expect(formatIntakeAccessibilityLabel(t, "fr", intake, "Prochaine : demain")).toBe(
      "08:05. Lundi et mercredi. Prochaine : demain. Lithium 250 mg, quantité 2",
    );
  });
});

describe("formatColorName", () => {
  it("names a swatch color, ignoring the case", () => {
    expect(formatColorName(t, "#d6c9f5")).toBe("lilas");
  });

  it("names any other color as a custom color", () => {
    expect(formatColorName(t, "#F58FB8")).toBe("couleur personnalisée");
  });
});

describe("formatPillDescription", () => {
  it("describes the shape, the size and the colors", () => {
    expect(
      formatPillDescription(t, {
        shape: "capsule",
        size: "medium",
        colors: ["#FBE29A", "#FFFFFF"],
      }),
    ).toBe("Gélule · moyenne · jaune et blanc");
  });

  it("names a color once when both halves are the same", () => {
    expect(
      formatPillDescription(t, { shape: "capsule", size: "small", colors: ["#B3E8E0", "#B3E8E0"] }),
    ).toBe("Gélule · petite · menthe");
  });

  it("describes a single color shape", () => {
    expect(
      formatPillDescription(t, { shape: "softgel", size: "large", colors: ["#F8C6DA", "#F8C6DA"] }),
    ).toBe("Capsule molle · grande · rose");
  });

  it("is translated in English", async () => {
    await i18n.changeLanguage("en");

    expect(
      formatPillDescription(t, {
        shape: "capsule",
        size: "medium",
        colors: ["#FBE29A", "#FFFFFF"],
      }),
    ).toBe("Capsule · medium · yellow and white");
  });
});

describe("formatShapeName", () => {
  it("returns the capitalized shape name", () => {
    expect(formatShapeName(t, "softgel")).toBe("Capsule molle");
    expect(formatShapeName(t, "square")).toBe("Carré");
    expect(formatShapeName(t, "sachet")).toBe("Sachet");
    expect(formatShapeName(t, "tube")).toBe("Tube");
    expect(formatShapeName(t, "syrup")).toBe("Sirop");
    expect(formatShapeName(t, "drops")).toBe("Gouttes");
    expect(formatShapeName(t, "nailPolish")).toBe("Vernis");
  });
});

describe("formatSizeName", () => {
  it("returns the capitalized size name", () => {
    expect(formatSizeName(t, "small")).toBe("Petite");
  });
});

describe("formatColorTitle", () => {
  it("returns the capitalized color name", () => {
    expect(formatColorTitle(t, "#C4DDF7")).toBe("Bleu ciel");
    expect(formatColorTitle(t, "#123456")).toBe("Couleur personnalisée");
  });
});
