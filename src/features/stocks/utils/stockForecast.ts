import type { Intake } from "@/domain/intake";
import { addDays, type IntakeLog, toLocalDate } from "@/domain/intakeLog";
import { cycleDaysOf, hasDueDays, isIntakeDueOn } from "@/domain/recurrence";
import type { Stock } from "@/domain/stock";

export type StockStatus = "low" | "sufficient" | "noSchedule";

export type StockForecast = {
  status: StockStatus;
  coversTreatment?: boolean;
  daysLeft?: number;
  lastCoveredDate?: Date;
  lowStockDate?: Date;
};

const DAYS_PER_WEEK = 7;
const MAXIMUM_SIMULATED_DAYS = 9999;
const STOCK_BAR_HORIZON_DAYS = 30;
const NO_HANDLED_INTAKE: ReadonlySet<string> = new Set();

function dosesOn(
  day: Date,
  medId: string,
  intakes: Intake[],
  handledIntakeIds: ReadonlySet<string>,
) {
  return intakes
    .filter((intake) => isIntakeDueOn(intake, day) && !handledIntakeIds.has(intake.id))
    .sort(
      (first, second) =>
        first.time.hour - second.time.hour || first.time.minute - second.time.minute,
    )
    .flatMap(({ medQuantities }) =>
      medQuantities.filter(({ med }) => med.id === medId).map(({ quantity }) => quantity),
    );
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function greatestCommonDivisor(first: number, second: number): number {
  return second === 0 ? first : greatestCommonDivisor(second, first % second);
}

function intakePeriodDays(intake: Intake): number {
  switch (intake.frequency) {
    case "weekly":
      return DAYS_PER_WEEK * intake.interval;
    case "cycle": {
      const { onDays, offDays } = cycleDaysOf(intake);
      return onDays + offDays;
    }
    default:
      return DAYS_PER_WEEK;
  }
}

function repeatingPeriodDays(intakes: Intake[]): number | null {
  if (intakes.some(({ frequency, endsOn }) => frequency === "monthly" || endsOn !== null)) {
    return null;
  }
  return intakes.reduce((period, intake) => {
    const intakePeriod = intakePeriodDays(intake);
    return (period * intakePeriod) / greatestCommonDivisor(period, intakePeriod);
  }, DAYS_PER_WEEK);
}

function lastEndsOn(intakes: Intake[]): string | null {
  if (intakes.some(({ endsOn }) => endsOn === null)) {
    return null;
  }
  return intakes.reduce(
    (latest, { endsOn }) => (endsOn !== null && endsOn > latest ? endsOn : latest),
    "",
  );
}

function periodConsumption(medId: string, intakes: Intake[], from: Date, period: number): number {
  return sum(
    Array.from({ length: period }, (_, day) =>
      sum(dosesOn(addDays(from, day), medId, intakes, NO_HANDLED_INTAKE)),
    ),
  );
}

function intakesOfMed(medId: string, intakes: Intake[]): Intake[] {
  return intakes.filter(({ medQuantities }) => medQuantities.some(({ med }) => med.id === medId));
}

function latestStartsOn(intakes: Intake[]): string {
  return intakes.reduce((latest, { startsOn }) => (startsOn > latest ? startsOn : latest), "");
}

function handledIntakeIdsOf(todayIntakeLogs: IntakeLog[]): Set<string> {
  return new Set(todayIntakeLogs.map(({ intakeId }) => intakeId));
}

export function isScheduled(medId: string, intakes: Intake[]): boolean {
  return intakesOfMed(medId, intakes).some(hasDueDays);
}

export function countCoveredDays(
  quantity: number,
  medId: string,
  intakes: Intake[],
  todayIntakeLogs: IntakeLog[],
  now: Date,
): number {
  if (quantity <= 0) {
    return 0;
  }
  const handledToday = handledIntakeIdsOf(todayIntakeLogs);
  const medIntakes = intakesOfMed(medId, intakes);
  const period = repeatingPeriodDays(medIntakes);
  const repeatingFrom = latestStartsOn(medIntakes);
  const endsOn = lastEndsOn(medIntakes);
  let hasSkippedPeriods = period === null;
  let remaining = quantity;

  for (let day = 0; day < MAXIMUM_SIMULATED_DAYS; day += 1) {
    const date = addDays(now, day);
    if (endsOn !== null && toLocalDate(date) > endsOn) {
      return MAXIMUM_SIMULATED_DAYS;
    }
    if (!hasSkippedPeriods && period !== null && day > 0 && toLocalDate(date) >= repeatingFrom) {
      hasSkippedPeriods = true;
      const consumption = periodConsumption(medId, medIntakes, date, period);
      if (consumption > 0) {
        // Skipping whole periods keeps the result exact: each one consumes the same quantity.
        const skippedPeriods = Math.max(0, Math.floor(remaining / consumption) - 1);
        remaining -= skippedPeriods * consumption;
        day += skippedPeriods * period;
      }
    }
    const handledIntakeIds = day === 0 ? handledToday : NO_HANDLED_INTAKE;
    for (const dose of dosesOn(addDays(now, day), medId, medIntakes, handledIntakeIds)) {
      if (remaining < dose) {
        return day;
      }
      remaining -= dose;
    }
  }
  return MAXIMUM_SIMULATED_DAYS;
}

export function computeStockForecast(
  stock: Stock,
  intakes: Intake[],
  todayIntakeLogs: IntakeLog[],
  now: Date,
): StockForecast {
  if (!isScheduled(stock.medId, intakes)) {
    return { status: stock.quantity <= 0 ? "low" : "noSchedule" };
  }
  const daysLeft = countCoveredDays(stock.quantity, stock.medId, intakes, todayIntakeLogs, now);
  if (
    daysLeft >= MAXIMUM_SIMULATED_DAYS &&
    lastEndsOn(intakesOfMed(stock.medId, intakes)) !== null
  ) {
    return { status: "sufficient", coversTreatment: true };
  }
  const isLow = stock.quantity <= 0 || daysLeft <= stock.lowStockDays;
  return {
    status: isLow ? "low" : "sufficient",
    daysLeft,
    lastCoveredDate: addDays(now, daysLeft - 1),
    lowStockDate: stock.quantity > 0 ? addDays(now, daysLeft - stock.lowStockDays) : undefined,
  };
}

export function countConsumedPills(
  medId: string,
  days: number,
  intakes: Intake[],
  todayIntakeLogs: IntakeLog[],
  now: Date,
): number {
  const handledToday = handledIntakeIdsOf(todayIntakeLogs);
  return sum(
    Array.from({ length: days }, (_, day) =>
      sum(dosesOn(addDays(now, day), medId, intakes, day === 0 ? handledToday : NO_HANDLED_INTAKE)),
    ),
  );
}

export function stockRatio({
  daysLeft,
  coversTreatment,
}: Pick<StockForecast, "daysLeft" | "coversTreatment">): number | undefined {
  if (coversTreatment === true) {
    return 1;
  }
  if (daysLeft === undefined) {
    return undefined;
  }
  return Math.min(1, Math.max(0, daysLeft / STOCK_BAR_HORIZON_DAYS));
}
