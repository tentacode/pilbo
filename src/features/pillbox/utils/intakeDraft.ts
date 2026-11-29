import {
  DEFAULT_CYCLE_OFF_DAYS,
  DEFAULT_CYCLE_ON_DAYS,
  DEFAULT_MONTHLY_INTERVAL,
  DEFAULT_WEEKLY_INTERVAL,
  type Intake,
  type IntakeFrequency,
  type IntakeRecurrence,
  isEveryDay,
  type Weekday,
  WEEKDAYS,
} from "@/domain/intake";
import { type Med, type MedQuantity, sortMedQuantities } from "@/domain/med";
import type { NotificationSound } from "@/domain/sound";

import type { IntakeToSave } from "@/features/pillbox/queries/saveIntake";

export type Rhythm = "everyDay" | "someDays" | "weekly" | "monthly" | "cycle";

export type IntakeDraft = IntakeRecurrence & {
  intakeId?: string;
  time: Intake["time"];
  rhythm: Rhythm;
  reminderIntervalMinutes: number;
  sound: NotificationSound;
  medQuantities: MedQuantity[];
};

const NEW_INTAKE_TIME = { hour: 8, minute: 0 };

function everyDayRecurrence(startsOn: string): IntakeRecurrence {
  return {
    frequency: "daily",
    interval: 1,
    startsOn,
    endsOn: null,
    cycleOnDays: null,
    cycleOffDays: null,
    days: [...WEEKDAYS],
  };
}

export function rhythmOf(recurrence: IntakeRecurrence): Rhythm {
  switch (recurrence.frequency) {
    case "daily":
      return isEveryDay(recurrence) ? "everyDay" : "someDays";
    case "weekly":
      return "weekly";
    case "monthly":
      return "monthly";
    case "cycle":
      return "cycle";
  }
}

export function createIntakeDraft(
  defaultReminderIntervalMinutes: number,
  defaultReminderSound: NotificationSound,
  today: string,
  intake?: Intake,
): IntakeDraft {
  if (intake === undefined) {
    return {
      time: NEW_INTAKE_TIME,
      rhythm: "everyDay",
      ...everyDayRecurrence(today),
      reminderIntervalMinutes: defaultReminderIntervalMinutes,
      sound: defaultReminderSound,
      medQuantities: [],
    };
  }
  return {
    intakeId: intake.id,
    time: intake.time,
    rhythm: rhythmOf(intake),
    frequency: intake.frequency,
    interval: intake.interval,
    startsOn: intake.startsOn,
    endsOn: intake.endsOn,
    cycleOnDays: intake.cycleOnDays,
    cycleOffDays: intake.cycleOffDays,
    days: intake.days,
    reminderIntervalMinutes: intake.reminderIntervalMinutes,
    sound: intake.sound,
    medQuantities: sortMedQuantities(intake.medQuantities),
  };
}

function earliestDate(first: string, second: string): string {
  return first < second ? first : second;
}

function frequencyOf(rhythm: Rhythm): IntakeFrequency {
  switch (rhythm) {
    case "everyDay":
    case "someDays":
      return "daily";
    case "weekly":
      return "weekly";
    case "monthly":
      return "monthly";
    case "cycle":
      return "cycle";
  }
}

function intervalOf(frequency: IntakeFrequency): number {
  switch (frequency) {
    case "weekly":
      return DEFAULT_WEEKLY_INTERVAL;
    case "monthly":
      return DEFAULT_MONTHLY_INTERVAL;
    default:
      return 1;
  }
}

export function withRhythm(
  draft: IntakeDraft,
  rhythm: Rhythm,
  initialStartsOn: string,
  today: string,
): Partial<IntakeDraft> {
  if (rhythm === draft.rhythm) {
    return {};
  }
  const dailyStartsOn = earliestDate(initialStartsOn, today);
  if (rhythm === "everyDay") {
    return { rhythm, ...everyDayRecurrence(dailyStartsOn), endsOn: draft.endsOn };
  }
  const frequency = frequencyOf(rhythm);
  const isCycle = frequency === "cycle";
  const hasNoDay = (frequency === "daily" || frequency === "weekly") && draft.days.length === 0;
  return {
    rhythm,
    frequency,
    interval: intervalOf(frequency),
    cycleOnDays: isCycle ? (draft.cycleOnDays ?? DEFAULT_CYCLE_ON_DAYS) : null,
    cycleOffDays: isCycle ? (draft.cycleOffDays ?? DEFAULT_CYCLE_OFF_DAYS) : null,
    ...(hasNoDay ? { days: [...WEEKDAYS] } : {}),
    ...(frequency === "daily" ? { startsOn: dailyStartsOn } : {}),
  };
}

export function recurrenceOf({
  frequency,
  interval,
  startsOn,
  endsOn,
  cycleOnDays,
  cycleOffDays,
  days,
}: IntakeDraft): IntakeRecurrence {
  return { frequency, interval, startsOn, endsOn, cycleOnDays, cycleOffDays, days };
}

export function previewIntakeOf(draft: IntakeDraft): Intake {
  return {
    id: draft.intakeId ?? "preview",
    time: draft.time,
    ...recurrenceOf(draft),
    reminderIntervalMinutes: draft.reminderIntervalMinutes,
    sound: draft.sound,
    medQuantities: draft.medQuantities,
  };
}

export function toggleDay(days: Weekday[], day: Weekday): Weekday[] {
  return days.includes(day)
    ? days.filter((selectedDay) => selectedDay !== day)
    : WEEKDAYS.filter((weekday) => weekday === day || days.includes(weekday));
}

export function addDraftMed(
  medQuantities: MedQuantity[],
  med: Med,
  quantity: number,
): MedQuantity[] {
  return sortMedQuantities([...medQuantities, { med, quantity }]);
}

export function replaceDraftMed(medQuantities: MedQuantity[], med: Med): MedQuantity[] {
  return sortMedQuantities(
    medQuantities.map((medQuantity) =>
      medQuantity.med.id === med.id ? { ...medQuantity, med } : medQuantity,
    ),
  );
}

export function draftSignature(draft: IntakeDraft): string {
  return JSON.stringify({
    time: draft.time,
    ...recurrenceOf(draft),
    reminderIntervalMinutes: draft.reminderIntervalMinutes,
    sound: draft.sound,
    medQuantities: draft.medQuantities.map(({ med, quantity }) => [med.id, quantity]),
  });
}

export function toIntakeToSave(draft: IntakeDraft): IntakeToSave {
  return {
    id: draft.intakeId,
    time: draft.time,
    ...recurrenceOf(draft),
    reminderIntervalMinutes: draft.reminderIntervalMinutes,
    sound: draft.sound,
    medQuantities: draft.medQuantities.map(({ med, quantity }) => ({ medId: med.id, quantity })),
  };
}
