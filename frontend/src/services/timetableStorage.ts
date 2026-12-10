import { TimetableCourse } from "../data/ffcsSlots";

import {
  AuthError,
  authenticatedRequest,
  getSession,
  requireSession,
  subscribeToSession,
} from "./authApi";

import { createStudentStorage } from "./studentStorage";

const STORAGE_KEY = "@vitss/timetable/v1";

interface TimetableResponse {
  configured: boolean;
  revision: number;
  courses: TimetableCourse[];
}

interface SyncState {
  studentId: string;
  accessToken: string;
  revision: number;
}

let syncState: SyncState | null = null;
let operation = 0;

subscribeToSession(() => {
  syncState = null;
  operation += 1;
});

export function isTimetableOnline(): boolean {
  const session = getSession();

  return Boolean(
    session &&
    syncState &&
    syncState.studentId === session.student.id &&
    syncState.accessToken === session.accessToken
  );
}

function assertSession(
  studentId: string,
  accessToken: string
): void {
  const current = requireSession();

  if (
    current.student.id !== studentId ||
    current.accessToken !== accessToken
  ) {
    throw new AuthError(
      "The active student session has changed.",
      401
    );
  }
}

async function request(
  method = "GET",
  body?: unknown
): Promise<TimetableResponse> {
  try {
    const data =
      await authenticatedRequest<TimetableResponse>(
        "/timetable/",
        {
          method,
          headers: {
            "Content-Type": "application/json",
          },
          body:
            body === undefined
              ? undefined
              : JSON.stringify(body),
        }
      );

    if (
      !Array.isArray(data.courses) ||
      !Number.isInteger(data.revision) ||
      data.revision < 0 ||
      typeof data.configured !== "boolean"
    ) {
      throw new Error("Invalid timetable response.");
    }

    return data;
  } catch (error) {
    if (
      error instanceof AuthError &&
      error.status === 409
    ) {
      throw new AuthError(
        "Timetable changed on another device. Reopen it before editing.",
        409
      );
    }

    throw error;
  }
}

export async function loadTimetable(): Promise<TimetableCourse[]> {
  const owner = requireSession();
  const studentId = owner.student.id;
  const accessToken = owner.accessToken;

  const storage = createStudentStorage();
  const currentOperation = ++operation;

  syncState = null;

  let remote: TimetableResponse;

  try {
    remote = await request();
  } catch (error) {
    assertSession(studentId, accessToken);

    if (currentOperation !== operation) {
      throw new Error("Timetable request superseded.");
    }

    // Never use cached data after an authorization error.
    if (error instanceof AuthError) {
      throw error;
    }

    // Offline fallback uses only this student's cache.
    const raw = await storage.getItem(STORAGE_KEY);

    assertSession(studentId, accessToken);

    if (currentOperation !== operation) {
      throw new Error("Timetable request superseded.");
    }

    if (!raw) {
      throw error;
    }

    const cached = JSON.parse(raw);

    if (!Array.isArray(cached)) {
      throw new Error("Invalid saved timetable.");
    }

    return cached as TimetableCourse[];
  }

  assertSession(studentId, accessToken);

  if (currentOperation !== operation) {
    throw new Error("Timetable request superseded.");
  }

  try {
    await storage.setItem(
      STORAGE_KEY,
      JSON.stringify(remote.courses)
    );
  } catch {
    console.warn("Unable to update timetable cache.");
  }

  assertSession(studentId, accessToken);

  if (currentOperation !== operation) {
    throw new Error("Timetable request superseded.");
  }

  syncState = {
    studentId,
    accessToken,
    revision: remote.revision,
  };

  return remote.courses;
}

export async function saveTimetable(
  courses: TimetableCourse[]
): Promise<void> {
  const owner = requireSession();
  const studentId = owner.student.id;
  const accessToken = owner.accessToken;

  if (!isTimetableOnline() || !syncState) {
    throw new Error(
      "Server unavailable. Reopen the timetable before editing."
    );
  }

  const storage = createStudentStorage();
  const revision = syncState.revision;
  const currentOperation = ++operation;

  // Prevent simultaneous writes using the same revision.
  syncState = null;

  const remote = await request("PUT", {
    revision,
    courses,
  });

  assertSession(studentId, accessToken);

  if (currentOperation !== operation) {
    throw new Error("Timetable operation superseded.");
  }

  try {
    await storage.setItem(
      STORAGE_KEY,
      JSON.stringify(remote.courses)
    );
  } catch {
    console.warn(
      "Timetable saved to server, but local cache failed."
    );
  }

  assertSession(studentId, accessToken);

  if (currentOperation !== operation) {
    throw new Error("Timetable operation superseded.");
  }

  syncState = {
    studentId,
    accessToken,
    revision: remote.revision,
  };
}

export async function clearTimetable(): Promise<void> {
  await saveTimetable([]);
}