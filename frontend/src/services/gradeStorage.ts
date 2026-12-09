import AsyncStorage from
  "@react-native-async-storage/async-storage";

import {
  GradeRecord,
  validateGradeRecord,
} from "../types/grades";

const STORAGE_KEY = "@vitss/examination/grades/v1";

let mutationQueue: Promise<unknown> =
  Promise.resolve();

function enqueue<T>(
  operation: () => Promise<T>
): Promise<T> {
  const result = mutationQueue.then(
    operation,
    operation
  );

  mutationQueue = result.then(
    () => undefined,
    () => undefined
  );

  return result;
}

export async function loadGradeRecords():
  Promise<GradeRecord[]> {

  const raw = await AsyncStorage.getItem(STORAGE_KEY);

  if (raw === null) return [];

  const parsed: unknown = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new Error("Invalid stored grade records.");
  }

  const ids = new Set<string>();

  for (const record of parsed) {
    validateGradeRecord(record);

    if (ids.has(record.id)) {
      throw new Error("Duplicate stored grade ID.");
    }

    ids.add(record.id);
  }

  return parsed as GradeRecord[];
}

export function saveGradeRecord(
  record: GradeRecord
): Promise<GradeRecord[]> {
  return enqueue(async () => {
    validateGradeRecord(record);

    const records = await loadGradeRecords();

    const normalized: GradeRecord = {
      ...record,
      semester: record.semester.trim(),
      course_code:
        record.course_code.trim().toUpperCase(),
      course_title: record.course_title.trim(),
      updated_at: new Date().toISOString(),
    };

    const duplicate = records.some(item =>
      item.id !== normalized.id &&
      item.semester.trim().toLowerCase() ===
        normalized.semester.toLowerCase() &&
      item.course_code.trim().toUpperCase() ===
        normalized.course_code
    );

    if (duplicate) {
      throw new Error(
        "This course already has a grade in the selected semester."
      );
    }

    const exists = records.some(
      item => item.id === normalized.id
    );

    const updated = exists
      ? records.map(item =>
          item.id === normalized.id
            ? normalized
            : item
        )
      : [...records, normalized];

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );

    return updated;
  });
}

export function deleteGradeRecord(
  id: string
): Promise<GradeRecord[]> {
  return enqueue(async () => {
    const records = await loadGradeRecords();

    const updated = records.filter(
      item => item.id !== id
    );

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );

    return updated;
  });
}
