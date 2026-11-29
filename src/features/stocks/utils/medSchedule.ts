import type { Intake } from "@/domain/intake";
import { hasDueDays } from "@/domain/recurrence";

export function scheduledIntakesOf(medId: string, intakes: Intake[]): Intake[] {
  return intakes.filter(
    (intake) => hasDueDays(intake) && intake.medQuantities.some(({ med }) => med.id === medId),
  );
}
