import type { Intake } from "@/domain/intake";
import { isIntakeEnded } from "@/domain/recurrence";
import type { Database } from "@/shared/database/types";

import { getAllIntakes } from "./getAllIntakes";

export function getOngoingIntakes(database: Database, today: Date): Intake[] {
  return getAllIntakes(database).filter((intake) => !isIntakeEnded(intake, today));
}
