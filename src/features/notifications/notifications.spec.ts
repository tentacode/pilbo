import * as Notifications from "expo-notifications";

import { resetReminders } from "./notifications";

jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve()),
  getPresentedNotificationsAsync: jest.fn(() => Promise.resolve([])),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
  dismissAllNotificationsAsync: jest.fn(() => Promise.resolve()),
  setBadgeCountAsync: jest.fn(() => Promise.resolve(true)),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve("")),
  SchedulableTriggerInputTypes: { DATE: "date" },
}));

const PENDING_INTAKE = { intakeId: "intake-1", intakeDay: "2026-10-14" };
const HANDLED_INTAKE = { intakeId: "intake-2", intakeDay: "2026-10-14" };

function presented(identifier: string, data: Record<string, unknown>): Notifications.Notification {
  return { request: { identifier, content: { data } } } as unknown as Notifications.Notification;
}

describe("resetReminders", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("only dismisses the displayed notifications that are no longer pending", async () => {
    jest
      .mocked(Notifications.getPresentedNotificationsAsync)
      .mockResolvedValue([
        presented("reminder-intake-1-2026-10-14T08:00", PENDING_INTAKE),
        presented("reminder-intake-2-2026-10-14T08:05", HANDLED_INTAKE),
      ]);

    await resetReminders([], [PENDING_INTAKE]);

    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.dismissAllNotificationsAsync).not.toHaveBeenCalled();
    expect(Notifications.dismissNotificationAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.dismissNotificationAsync).toHaveBeenCalledWith(
      "reminder-intake-2-2026-10-14T08:05",
    );
    expect(Notifications.setBadgeCountAsync).toHaveBeenCalledWith(1);
  });
});
