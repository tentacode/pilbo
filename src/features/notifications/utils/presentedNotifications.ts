import { type ReminderContent, type ReminderIntake, reminderIntakeOf } from "./reminderActions";

export type PresentedNotification = {
  request: { identifier: string; content: ReminderContent };
};

type PresentedNotificationsTriage = {
  staleIdentifiers: string[];
  displayedIntakeCount: number;
};

function reminderIntakeKey({ intakeId, intakeDay }: ReminderIntake): string {
  return `${intakeId}/${intakeDay}`;
}

export function triagePresentedNotifications(
  presentedNotifications: PresentedNotification[],
  pendingReminderIntakes: ReminderIntake[],
): PresentedNotificationsTriage {
  const pendingKeys = new Set(pendingReminderIntakes.map(reminderIntakeKey));
  const staleIdentifiers: string[] = [];
  const displayedKeys = new Set<string>();
  for (const { request } of presentedNotifications) {
    const reminderIntake = reminderIntakeOf(request.content);
    const key = reminderIntake && reminderIntakeKey(reminderIntake);
    if (key !== undefined && pendingKeys.has(key)) {
      displayedKeys.add(key);
    } else {
      staleIdentifiers.push(request.identifier);
    }
  }
  return { staleIdentifiers, displayedIntakeCount: displayedKeys.size };
}
