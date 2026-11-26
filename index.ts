// Must stay the first import: errors are recorded from the very start of the app
import "@/shared/error-log/setUpErrorLog";

import "expo-router/entry";

import { startReminderActionHandling } from "@/features/notifications/reminderActionHandling";

startReminderActionHandling();
