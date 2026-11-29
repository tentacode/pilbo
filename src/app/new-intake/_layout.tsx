import { Stack } from "expo-router";

import { IntakeDraftProvider } from "@/features/pillbox/hooks/useIntakeDraft";
import { MedDraftProvider } from "@/features/pillbox/hooks/useMedDraft";

export default function NewIntakeLayout() {
  return (
    <IntakeDraftProvider>
      <MedDraftProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="schedule" />
          <Stack.Screen name="review" />
          <Stack.Screen name="med" options={{ presentation: "modal" }} />
          <Stack.Screen name="appearance" options={{ presentation: "modal" }} />
          <Stack.Screen name="recurrence" options={{ presentation: "modal" }} />
          <Stack.Screen name="sound" options={{ presentation: "modal" }} />
        </Stack>
      </MedDraftProvider>
    </IntakeDraftProvider>
  );
}
