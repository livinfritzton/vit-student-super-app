import { createAcademicCollection } from "./academicCollection";

import {
  GradeRecord,
  validateGradeRecord,
} from "../types/grades";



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

async function validateRecords(parsed: GradeRecord[]):
  Promise<GradeRecord[]> {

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
  const collection = createAcademicCollection<GradeRecord>("grades");
  return enqueue(async () => {
    validateGradeRecord(record);

    const snapshot = await collection.readOnline();
    const records = await validateRecords(snapshot.records);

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

    return collection.save(updated, snapshot.revision);
  });
}

export function deleteGradeRecord(
  id: string
): Promise<GradeRecord[]> {
  const collection = createAcademicCollection<GradeRecord>("grades");
  return enqueue(async () => {
    const snapshot = await collection.readOnline();
    const records = await validateRecords(snapshot.records);

    const updated = records.filter(
      item => item.id !== id
    );

    return collection.save(updated, snapshot.revision);
  });
}


export async function loadGradeRecords(): Promise<GradeRecord[]> {
  const collection = createAcademicCollection<GradeRecord>("grades");
  return validateRecords(await collection.read());
}