import * as Notifications from "expo-notifications";

import { soundFileOf } from "@/domain/sound";

import type { PlannedReminder } from "./utils/planReminders";
import { triagePresentedNotifications } from "./utils/presentedNotifications";
import { REMINDER_CATEGORY_IDENTIFIER, type ReminderIntake } from "./utils/reminderActions";
import { reminderBadge } from "./utils/reminderBadge";

// Without this handler, iOS hides notifications while the app is in the foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export type PermissionStatus = "granted" | "denied" | "undetermined";

export async function requestPermission(): Promise<boolean> {
  const { granted } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: true },
  });
  return granted;
}

export async function getPermissionGranted(): Promise<boolean> {
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

export async function getPermissionStatus(): Promise<PermissionStatus> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted) {
    return "granted";
  }
  return canAskAgain ? "undetermined" : "denied";
}

export async function resetReminders(
  plannedReminders: PlannedReminder[],
  pendingReminderIntakes: ReminderIntake[],
): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const { staleIdentifiers, displayedIntakeCount } = triagePresentedNotifications(
    await Notifications.getPresentedNotificationsAsync(),
    pendingReminderIntakes,
  );
  for (const identifier of staleIdentifiers) {
    await Notifications.dismissNotificationAsync(identifier);
  }
  await Notifications.setBadgeCountAsync(reminderBadge(displayedIntakeCount) ?? 0);

  for (const {
    identifier,
    date,
    title,
    body,
    badge,
    presentationGroup,
    reminderIntake,
    interruptionLevel,
    sound,
    channelId,
  } of plannedReminders) {
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title,
        body,
        ...(badge === undefined ? {} : { badge }),
        data: {
          ...(presentationGroup === undefined ? {} : { presentationGroup }),
          ...reminderIntake,
        },
        ...(reminderIntake === undefined
          ? {}
          : { categoryIdentifier: REMINDER_CATEGORY_IDENTIFIER }),
        sound: soundFileOf(sound),
        interruptionLevel,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId },
    });
  }
}
