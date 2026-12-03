import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";

import type { Intake } from "@/domain/intake";
import { fromLocalDateTime, toLocalDate } from "@/domain/intakeLog";
import { database } from "@/shared/database/database";

import { useCurrentMinute } from "@/features/today/hooks/useCurrentMinute";
import { useRefreshOnForeground } from "@/features/today/hooks/useRefreshOnForeground";
import { getDayData } from "@/features/today/queries/getDayData";
import { getUpcomingIntake } from "@/features/today/queries/getUpcomingIntake";
import {
  areAllIntakesHandled,
  computeTodayIntakes,
  countTodayIntakes,
} from "@/features/today/utils/computeTodayIntakes";
import type { MedLogOfDay, TodaySections, UpcomingIntake } from "@/features/today/utils/todayTypes";

type TodayData = {
  date: Date;
  intakes: Intake[];
  sections: TodaySections;
  medLogs: MedLogOfDay[];
  isEmpty: boolean;
  upcomingIntake: UpcomingIntake | null;
  isAllHandled: boolean;
  refresh: () => void;
};

export function useTodayData(): TodayData {
  const now = useCurrentMinute();
  const localDate = toLocalDate(now);
  const [storedData, setStoredData] = useState(() => getDayData(database, now));

  const refresh = useCallback(() => {
    setStoredData(getDayData(database, new Date()));
  }, []);

  useFocusEffect(refresh);
  useRefreshOnForeground(refresh);

  if (storedData.localDate !== localDate) {
    setStoredData(getDayData(database, now));
  }

  const upcomingIntake = useMemo(
    () =>
      storedData.intakes.length === 0
        ? getUpcomingIntake(database, fromLocalDateTime(`${storedData.localDate}T00:00`))
        : null,
    [storedData],
  );

  return useMemo(() => {
    const sections = computeTodayIntakes(storedData.intakes, storedData.intakeLogs, now);
    return {
      date: now,
      intakes: storedData.intakes,
      sections,
      medLogs: storedData.medLogs,
      isEmpty: countTodayIntakes(sections) === 0,
      upcomingIntake,
      isAllHandled: areAllIntakesHandled(sections),
      refresh,
    };
  }, [storedData, now, upcomingIntake, refresh]);
}
