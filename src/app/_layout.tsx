import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { IS_DEV_VARIANT } from "@/config/appVariant";
import { useDesignSystemFonts } from "@/design-system/fonts";
import { useReminderScheduling } from "@/features/notifications/hooks/useReminderScheduling";
import { isFirstLaunch, useOnboardingStore } from "@/features/onboarding/store/onboardingStore";
import { setupFirstLaunch } from "@/features/onboarding/utils/setupFirstLaunch";
import { useColorSchemeSync } from "@/features/settings/hooks/useColorSchemeSync";
import { useI18nLanguageSync } from "@/features/settings/hooks/useI18nLanguageSync";
import { applyStoredColorScheme } from "@/features/settings/utils/appColorScheme";
import { getAppLanguage } from "@/features/settings/utils/appLanguage";
import { DatabaseErrorScreen } from "@/shared/database/DatabaseErrorScreen";
import { useDatabaseReady } from "@/shared/database/hooks/useDatabaseReady";
import type { Database } from "@/shared/database/types";
import { FatalErrorGate } from "@/shared/error-log/components/FatalErrorGate";
import { UnexpectedExitDialog } from "@/shared/error-log/components/UnexpectedExitDialog";
import { useFatalError } from "@/shared/error-log/hooks/useFatalError";
import { useNavigationBreadcrumbs } from "@/shared/error-log/hooks/useNavigationBreadcrumbs";
import { useSessionTracking } from "@/shared/error-log/hooks/useSessionTracking";
import { setI18nLanguage } from "@/shared/i18n/i18n";

export { ErrorBoundary } from "@/shared/error-handling/ErrorBoundary";

SplashScreen.preventAutoHideAsync();
setI18nLanguage(getAppLanguage());
applyStoredColorScheme();

function onDatabaseMigrated(database: Database): void {
  setupFirstLaunch(database, { isDevVariant: IS_DEV_VARIANT, isFirstLaunch: isFirstLaunch() });
}

export default function RootLayout() {
  const fontsReady = useDesignSystemFonts();
  const onboardingDone = useOnboardingStore((state) => state.onboardingDone);
  const { isReady: databaseReady, error: databaseError } = useDatabaseReady(onDatabaseMigrated);
  const fatalError = useFatalError();
  const canHideSplash =
    fatalError !== null || (fontsReady && (databaseReady || databaseError !== undefined));
  useReminderScheduling(databaseReady);
  useSessionTracking();
  useNavigationBreadcrumbs();
  useI18nLanguageSync();
  useColorSchemeSync();

  useEffect(() => {
    if (canHideSplash) {
      SplashScreen.hideAsync();
    }
  }, [canHideSplash]);

  if (!canHideSplash) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider>
        <StatusBar style="auto" />
        <FatalErrorGate>
          {databaseError ? (
            <DatabaseErrorScreen error={databaseError} />
          ) : (
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Protected guard={!onboardingDone}>
                <Stack.Screen name="onboarding" />
              </Stack.Protected>
              <Stack.Protected guard={onboardingDone}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="not-medical" />
                <Stack.Screen name="new-intake" />
                <Stack.Screen name="intake" options={{ presentation: "modal" }} />
                <Stack.Screen name="med" options={{ presentation: "modal" }} />
                <Stack.Screen name="med-appearance" options={{ presentation: "modal" }} />
                <Stack.Screen name="med-log" options={{ presentation: "modal" }} />
                <Stack.Screen name="stock" options={{ presentation: "modal" }} />
                <Stack.Screen name="day/[date]" options={{ presentation: "modal" }} />
                <Stack.Screen name="intake-log" options={{ presentation: "modal" }} />
                <Stack.Screen name="sound" options={{ presentation: "modal" }} />
              </Stack.Protected>
            </Stack>
          )}
        </FatalErrorGate>
        <UnexpectedExitDialog />
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
