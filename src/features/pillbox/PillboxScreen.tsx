import { router } from "expo-router";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { IconButton } from "@/design-system/components/IconButton/IconButton";
import { Screen } from "@/design-system/components/Screen/Screen";
import { ScreenHeader } from "@/design-system/components/ScreenHeader/ScreenHeader";
import { Text } from "@/design-system/components/Text/Text";

import { IntakeList } from "./components/IntakeList";
import { PillboxEmptyState } from "./components/PillboxEmptyState";
import { styles } from "./PillboxScreen.styles";
import { usePillboxData } from "@/features/pillbox/hooks/usePillboxData";

function openNewIntake() {
  router.push("/new-intake");
}

function openIntake(intakeId: string) {
  router.push({ pathname: "/intake", params: { intakeId } });
}

export function PillboxScreen() {
  const { t } = useTranslation("pillbox");
  const { ongoingIntakes, endedIntakes, nextIntakeDates, now } = usePillboxData();

  return (
    <Screen>
      <ScreenHeader
        title={t("Pilulier")}
        action={
          <IconButton
            icon="plus"
            accessibilityLabel={t("Nouvelle prise")}
            onPress={openNewIntake}
          />
        }
      />
      {ongoingIntakes.length === 0 && endedIntakes.length === 0 ? (
        <PillboxEmptyState onCreateIntake={openNewIntake} />
      ) : (
        <View style={styles.sections}>
          <IntakeList
            intakes={ongoingIntakes}
            nextIntakeDates={nextIntakeDates}
            now={now}
            onIntakePress={openIntake}
          />
          {endedIntakes.length === 0 ? null : (
            <View style={styles.endedSection}>
              <Text
                variant="smallBold"
                tone="secondary"
                accessibilityRole="header"
                style={styles.sectionTitle}
              >
                {t("Terminées")}
              </Text>
              <IntakeList
                intakes={endedIntakes}
                nextIntakeDates={new Map()}
                now={now}
                onIntakePress={openIntake}
              />
            </View>
          )}
        </View>
      )}
    </Screen>
  );
}
