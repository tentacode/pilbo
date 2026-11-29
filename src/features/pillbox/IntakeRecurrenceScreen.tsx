import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { Sheet } from "@/design-system/components/Sheet/Sheet";

import { CycleRecurrenceFields } from "./components/CycleRecurrenceFields";
import { MonthlyRecurrenceFields } from "./components/MonthlyRecurrenceFields";
import { RecurrenceSummary } from "./components/RecurrenceSummary";
import { WeekdayRecurrenceFields } from "./components/WeekdayRecurrenceFields";
import { useIntakeDraft } from "./hooks/useIntakeDraft";
import { recurrenceOf } from "./utils/intakeDraft";
import { formatRecurrence, formatStartsOn } from "./utils/recurrenceFormatters";
import { styles } from "./IntakeRecurrenceScreen.styles";
import { formatIntakeTime } from "@/shared/i18n/formatters";
import { useLanguage } from "@/shared/i18n/hooks/useLanguage";

type IntakeRecurrenceScreenProps = {
  isModal?: boolean;
};

export function IntakeRecurrenceScreen({ isModal = false }: IntakeRecurrenceScreenProps) {
  const { t } = useTranslation("pillbox");
  const language = useLanguage();
  const intakeDraft = useIntakeDraft();
  const { draft, initialDraft } = intakeDraft;
  const [today] = useState(() => new Date());
  const recurrence = recurrenceOf(draft);

  return (
    <Sheet
      title={t("Quand prendre mes médicaments")}
      leftAction={
        isModal
          ? { label: t("OK"), isStrong: true, onPress: () => router.back() }
          : {
              label:
                initialDraft.intakeId === undefined
                  ? t("Nouvelle prise")
                  : t("Prise de {{time}}", { time: formatIntakeTime(draft.time) }),
              icon: "chevronLeft",
              onPress: () => router.back(),
            }
      }
      footer={
        <RecurrenceSummary
          recurrence={formatRecurrence(t, language, recurrence)}
          startsOn={
            draft.frequency === "daily"
              ? null
              : formatStartsOn(t, language, recurrence.startsOn, today)
          }
        />
      }
    >
      <View style={styles.content}>
        {draft.frequency === "monthly" ? (
          <MonthlyRecurrenceFields
            recurrence={recurrence}
            today={today}
            onIntervalChange={intakeDraft.setInterval}
            onStartsOnChange={intakeDraft.setStartsOn}
          />
        ) : draft.frequency === "cycle" ? (
          <CycleRecurrenceFields
            recurrence={recurrence}
            today={today}
            onOnDaysChange={intakeDraft.setCycleOnDays}
            onOffDaysChange={intakeDraft.setCycleOffDays}
            onStartsOnChange={intakeDraft.setStartsOn}
          />
        ) : (
          <WeekdayRecurrenceFields
            recurrence={recurrence}
            today={today}
            onDayPress={intakeDraft.toggleDay}
            onIntervalChange={intakeDraft.setInterval}
            onStartsOnChange={intakeDraft.setStartsOn}
          />
        )}
      </View>
    </Sheet>
  );
}

export function NewIntakeRecurrenceScreen() {
  return <IntakeRecurrenceScreen isModal />;
}
