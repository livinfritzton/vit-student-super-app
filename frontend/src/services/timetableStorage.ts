import AsyncStorage from "@react-native-async-storage/async-storage";
import { TimetableCourse } from "../data/ffcsSlots";
import { API_BASE_URL } from "./api";

const STORAGE_KEY = "@vitss/timetable/v1";
const BACKUP_KEY = "@vitss/timetable/pre-sync-backup";
const MIGRATED_KEY = "@vitss/timetable/migrated";

interface TimetableResponse {
  configured: boolean;
  revision: number;
  courses: TimetableCourse[];
}

let revision: number | null = null;
let online = false;

export function isTimetableOnline() {
  return online;
}

async function request(
  method = "GET",
  body?: unknown
): Promise<TimetableResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `${API_BASE_URL}/timetable/`,
      {
        method,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
        },
        body: body === undefined
          ? undefined
          : JSON.stringify(body),
      }
    );

    if (response.status === 409) {
      throw new Error(
        "Timetable changed on another device. Reopen the timetable before editing."
      );
    }

    if (!response.ok) {
      throw new Error(`Timetable API error (${response.status})`);
    }

    const data = await response.json();

    if (
      !Array.isArray(data.courses) ||
      !Number.isInteger(data.revision) ||
      typeof data.configured !== "boolean"
    ) {
      throw new Error("Invalid timetable response.");
    }

    return data;
  } finally {
    clearTimeout(timeout);
  }
}

async function loadLocal(): Promise<TimetableCourse[]> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);

  if (!stored) return [];

  const parsed = JSON.parse(stored);

  if (!Array.isArray(parsed)) {
    throw new Error("Invalid saved timetable.");
  }

  return parsed;
}

async function cacheCourses(courses: TimetableCourse[]) {
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(courses)
  );
}

export async function loadTimetable(): Promise<TimetableCourse[]> {
  online = false;
  revision = null;

  const local = await loadLocal();

  try {
    let remote = await request();

    const migrated = await AsyncStorage.getItem(MIGRATED_KEY);

    if (!migrated && local.length > 0) {
      await AsyncStorage.setItem(
        BACKUP_KEY,
        JSON.stringify(local)
      );

      if (!remote.configured) {
        remote = await request("PUT", {
          revision: remote.revision,
          courses: local,
        });
      }
    }

    await cacheCourses(remote.courses);

    if (remote.configured) {
      await AsyncStorage.setItem(MIGRATED_KEY, "true");
    }

    revision = remote.revision;
    online = true;

    return remote.courses;
  } catch {
    return local;
  }
}

export async function saveTimetable(
  courses: TimetableCourse[]
): Promise<void> {
  if (!online || revision === null) {
    throw new Error(
      "Server unavailable. Reconnect before editing."
    );
  }

  let remote: TimetableResponse;

  try {
    remote = await request("PUT", {
      revision,
      courses,
    });
  } catch (error) {
    online = false;
    revision = null;
    throw error;
  }

  revision = remote.revision;

  try {
    await cacheCourses(remote.courses);
    await AsyncStorage.setItem(MIGRATED_KEY, "true");
  } catch {
    console.warn("Timetable saved to server, but local cache failed.");
  }
}

export async function clearTimetable(): Promise<void> {
  await saveTimetable([]);
}
