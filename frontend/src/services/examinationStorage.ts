import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  ExamEntry,
  CourseMarks,
} from "../types/examination";

const EXAM_KEY = "@vitss/examination/schedule/v1";
const MARKS_KEY = "@vitss/examination/marks/v1";

async function readRecords<T>(
  key: string
): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);

  if (!raw) return [];

  const data = JSON.parse(raw);

  if (!Array.isArray(data)) {
    throw new Error("Invalid examination storage data.");
  }

  return data as T[];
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

export function loadExamEntries(): Promise<ExamEntry[]> {
  return readRecords<ExamEntry>(EXAM_KEY);
}

export function saveExamEntry(
  entry: ExamEntry
): Promise<ExamEntry[]> {
  return transaction(async () => {
    const entries = await loadExamEntries();

    const updated = {
      ...entry,
      updated_at: new Date().toISOString(),
    };

    const next = [
      ...entries.filter(item => item.id !== entry.id),
      updated,
    ];

    await AsyncStorage.setItem(
      EXAM_KEY,
      JSON.stringify(next)
    );

    return next;
  });
}

export function deleteExamEntry(
  id: string
): Promise<ExamEntry[]> {
  return transaction(async () => {
    const entries = await loadExamEntries();

    const next = entries.filter(item => item.id !== id);

    await AsyncStorage.setItem(
      EXAM_KEY,
      JSON.stringify(next)
    );

    return next;
  });
}

export function saveImportedExams(
  imported: ExamEntry[]
): Promise<ExamEntry[]> {
  return transaction(async () => {
    const existing = await loadExamEntries();
    const next = [...existing];

    for (const entry of imported) {
      const index = next.findIndex(item =>
        item.id === entry.id ||
        (
          !!entry.class_id &&
          item.semester === entry.semester &&
          item.exam_type === entry.exam_type &&
          item.class_id === entry.class_id &&
          item.course_code === entry.course_code
        )
      );

      const updated: ExamEntry = {
        ...entry,
        source: "import",
        updated_at: new Date().toISOString(),
      };

      if (index >= 0) {
        next[index] = {
          ...updated,
          id: next[index].id,
        };
      } else {
        next.push(updated);
      }
    }

    await AsyncStorage.setItem(
      EXAM_KEY,
      JSON.stringify(next)
    );

    return next;
  });
}

export function loadCourseMarks(): Promise<CourseMarks[]> {
  return readRecords<CourseMarks>(MARKS_KEY);
}

export function saveCourseMarks(
  course: CourseMarks
): Promise<CourseMarks[]> {
  return transaction(async () => {
    const courses = await loadCourseMarks();

    const next = [
      ...courses.filter(item => item.id !== course.id),
      {
        ...course,
        updated_at: new Date().toISOString(),
      },
    ];

    await AsyncStorage.setItem(
      MARKS_KEY,
      JSON.stringify(next)
    );

    return next;
  });
}

export function deleteCourseMarks(
  id: string
): Promise<CourseMarks[]> {
  return transaction(async () => {
    const courses = await loadCourseMarks();

    const next = courses.filter(item => item.id !== id);

    await AsyncStorage.setItem(
      MARKS_KEY,
      JSON.stringify(next)
    );

    return next;
  });
}

export function getSemesters(
  entries: { semester: string }[]
): string[] {
  return [...new Set(
    entries.map(item => item.semester)
  )].sort();
}

export function getExamTimestamp(
  date: string | null,
  time: string | null
): number | null {
  if (!date || !time) return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return null;
  }

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return null;
  }

  const timestamp = Date.parse(
    `${date}T${time}:00+05:30`
  );

  if (!Number.isFinite(timestamp)) return null;

  const normalized = new Date(
    timestamp + 330 * 60000
  ).toISOString().slice(0, 10);

  return normalized === date ? timestamp : null;
}

export type ExamStatus =
  | "Upcoming"
  | "In Progress"
  | "Completed"
  | "Unscheduled";

export function getExamStatus(
  entry: ExamEntry,
  now = Date.now()
): ExamStatus {
  const start = getExamTimestamp(
    entry.exam_date,
    entry.start_time
  );

  const end = getExamTimestamp(
    entry.exam_date,
    entry.end_time
  );

  if (start === null) return "Unscheduled";

  if (now < start) return "Upcoming";

  if (end === null || end <= start) {
    return "Unscheduled";
  }

  if (now < end) return "In Progress";

  return "Completed";
}

export function getNextExam(
  entries: ExamEntry[],
  now = Date.now()
): ExamEntry | null {
  const upcoming = entries
    .filter(item =>
      getExamStatus(item, now) === "Upcoming"
    )
    .sort((a, b) =>
      (getExamTimestamp(a.exam_date, a.start_time) ?? Infinity)
      -
      (getExamTimestamp(b.exam_date, b.start_time) ?? Infinity)
    );

  return upcoming[0] ?? null;
}
