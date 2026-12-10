import { Platform } from "react-native";
import { createStudentStorage } from "./studentStorage";
import { ExamEntry } from "../types/examination";
import { getExamTimestamp } from "./examinationStorage";

const PREF_KEY = "@vitss/examination/reminders/v1";
const CHANNEL = "exam-reminders";
const OWNER = "vitss-examination";

export const REMINDER_OPTIONS = [
  { label: "7 days before", minutes: 10080 },
  { label: "1 day before", minutes: 1440 },
  { label: "2 hours before", minutes: 120 },
  { label: "1 hour before", minutes: 60 },
  { label: "30 minutes before", minutes: 30 },
  { label: "15 minutes before", minutes: 15 },
];

export interface ReminderPreferences {
  enabled: boolean;
  offsets: number[];
}

const DEFAULT_PREFERENCES: ReminderPreferences = {
  enabled: false,
  offsets: [1440, 120, 30],
};

export function notificationsSupported(): boolean {
  return Platform.OS === "android" || Platform.OS === "ios";
}

async function notificationModule() {
  if (!notificationsSupported()) {
    throw new Error(
      "Exam notifications are available on supported mobile builds only."
    );
  }

  return import("expo-notifications");
}

export async function loadReminderPreferences():
  Promise<ReminderPreferences> {

  const storage = createStudentStorage();
  const raw = await storage.getItem(PREF_KEY);

  if (!raw) {
    return {
      ...DEFAULT_PREFERENCES,
      offsets: [...DEFAULT_PREFERENCES.offsets],
    };
  }

  const data = JSON.parse(raw);

  const allowed = REMINDER_OPTIONS.map(item => item.minutes);

  const offsets: number[] = Array.isArray(data.offsets)
    ? data.offsets.filter(
        (value: unknown): value is number =>
          typeof value === "number" &&
          allowed.includes(value)
      )
    : [...DEFAULT_PREFERENCES.offsets];

  return {
    enabled: data.enabled === true,
    offsets: [...new Set(offsets)],
  };
}

export async function saveReminderPreferences(
  preferences: ReminderPreferences
): Promise<void> {
  const allowed = REMINDER_OPTIONS.map(item => item.minutes);

  const validated = {
    enabled: preferences.enabled === true,
    offsets: [...new Set(
      preferences.offsets.filter(value =>
        allowed.includes(value)
      )
    )],
  };

  const storage = createStudentStorage();
  await storage.setItem(
    PREF_KEY,
    JSON.stringify(validated)
  );
}

export async function requestReminderPermission():
  Promise<boolean> {

  if (!notificationsSupported()) return false;

  const Notifications = await notificationModule();

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(
      CHANNEL,
      {
        name: "Examination reminders",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
      }
    );
  }

  const existing = await Notifications.getPermissionsAsync();

  if (existing.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();

  return requested.granted;
}

export async function configureNotificationHandler() {
  if (!notificationsSupported()) return;

  const Notifications = await notificationModule();

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

let queue: Promise<void> = Promise.resolve();

function transaction<T>(
  operation: () => Promise<T>
): Promise<T> {
  const result = queue.then(operation);

  queue = result.then(
    () => undefined,
    () => undefined
  );

  return result;
}

async function cancelOwnedNotifications(
  examId?: string
): Promise<number> {
  if (!notificationsSupported()) return 0;

  const Notifications = await notificationModule();

  const scheduled =
    await Notifications.getAllScheduledNotificationsAsync();

  let cancelled = 0;

  for (const item of scheduled) {
    const data = item.content.data;

    if (
      data?.owner === OWNER &&
      (!examId || data?.examId === examId)
    ) {
      await Notifications.cancelScheduledNotificationAsync(
        item.identifier
      );

      cancelled++;
    }
  }

  return cancelled;
}

export function cancelExamReminders(
  examId: string
): Promise<number> {
  return transaction(() =>
    cancelOwnedNotifications(examId)
  );
}

export function cancelAllExamReminders():
  Promise<number> {
  return transaction(() =>
    cancelOwnedNotifications()
  );
}

export interface ReminderSyncResult {
  scheduled: number;
  skipped: number;
  cancelled: number;
  failed: number;
  supported: boolean;
  permissionGranted: boolean;
}

function syncExamRemindersInternal(
  entries: ExamEntry[]
): Promise<ReminderSyncResult> {
  return transaction(async () => {
    const result: ReminderSyncResult = {
      scheduled: 0,
      skipped: 0,
      cancelled: 0,
      failed: 0,
      supported: notificationsSupported(),
      permissionGranted: false,
    };

    if (!result.supported) return result;

    const Notifications = await notificationModule();
    const preferences = await loadReminderPreferences();

    result.cancelled = await cancelOwnedNotifications();

    if (!preferences.enabled) return result;

    const permission =
      await Notifications.getPermissionsAsync();

    result.permissionGranted = permission.granted;

    if (!permission.granted) return result;

    const now = Date.now();

    const candidates: {
      exam: ExamEntry;
      offset: number;
      timestamp: number;
    }[] = [];

    for (const exam of entries) {
      const start = getExamTimestamp(
        exam.exam_date,
        exam.start_time
      );

      if (start === null || start <= now) {
        result.skipped++;
        continue;
      }

      for (const offset of preferences.offsets) {
        const timestamp = start - offset * 60000;

        if (timestamp <= now) {
          result.skipped++;
          continue;
        }

        candidates.push({
          exam,
          offset,
          timestamp,
        });
      }
    }

    candidates.sort(
      (a, b) => a.timestamp - b.timestamp
    );

    // Conservative limit to avoid excessive pending alerts.
    const selected = candidates.slice(0, 48);

    result.skipped += candidates.length - selected.length;

    for (const item of selected) {
      const label =
        REMINDER_OPTIONS.find(
          option => option.minutes === item.offset
        )?.label ?? `${item.offset} minutes before`;

      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "VITSS - Exam reminder",
            body:
              `Examination reminder: ${label}. ` +
              "Open VITSS and verify your schedule in VTOP.",
            sound: "default",
            data: {
              owner: OWNER,
              examId: item.exam.id,
              offset: item.offset,
            },
          },
          trigger: {
            type:
              Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(item.timestamp),
            ...(Platform.OS === "android"
              ? { channelId: CHANNEL }
              : {}),
          },
        });

        result.scheduled++;
      } catch {
        result.failed++;
      }
    }

    return result;
  });
}

export async function getScheduledReminderCount():
  Promise<number> {
  if (!notificationsSupported()) return 0;

  const Notifications = await notificationModule();

  const scheduled =
    await Notifications.getAllScheduledNotificationsAsync();

  return scheduled.filter(
    item => item.content.data?.owner === OWNER
  ).length;
}


// Temporary safety gate during account isolation.
export function syncExamReminders(
  _entries: ExamEntry[]
): Promise<ReminderSyncResult> {
  return transaction(async () => {
    const cancelled = await cancelOwnedNotifications();

    return {
      scheduled: 0,
      skipped: 0,
      cancelled,
      failed: 0,
      supported: false,
      permissionGranted: false,
    };
  });
}