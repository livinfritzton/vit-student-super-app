
import {
  authenticatedRequest,
  AuthError,
} from "./authApi";

export interface AcademicCourse {
  course_code: string;
  course_name: string;
  course_type: string;
  slot: string;
  class_id: string;
  faculty_name: string;
}

export interface AttendanceSnapshot {
  course: AcademicCourse;
  attended: number;
  total: number;
}

export type AcademicSource =
  | "demo"
  | "student_import"
  | "vtop";

export interface AcademicSnapshot {
  semester_id: string;
  source: AcademicSource;
  synced_at: string;
  attendance: AttendanceSnapshot[];
}

export interface SnapshotResponse {
  revision: number;
  snapshot: AcademicSnapshot;
}

export async function getAcademicSnapshot(
  semesterId: string,
  source: AcademicSource = "student_import"
): Promise<SnapshotResponse | null> {
  const query = new URLSearchParams({
    semester_id: semesterId,
    source,
  });

  try {
    return await authenticatedRequest<SnapshotResponse>(
      `/academic/snapshot?${query.toString()}`
    );
  } catch (error) {
    if (
      error instanceof AuthError &&
      error.status === 404
    ) {
      return null;
    }

    throw error;
  }
}

export function calculatePercentage(
  attended: number,
  total: number
): number | null {
  if (total === 0) return null;

  return Math.round(
    (attended * 10000) / total
  ) / 100;
}
