import type { Grade } from "../services/cgpaApi";

export const GRADES: readonly Grade[] = [
  "S", "A", "B", "C", "D", "E", "F",
];

export const GRADE_POINTS: Record<Grade, number> = {
  S: 10,
  A: 9,
  B: 8,
  C: 7,
  D: 6,
  E: 5,
  F: 0,
};

export interface GradeRecord {
  id: string;
  semester: string;
  course_code: string;
  course_title: string;
  course_type: string;
  credits: number;
  grade: Grade;
  faculty: string;
  published_date: string | null;
  remark: string;
  updated_at: string;
}

export interface GradeSummary {
  gpa: number | null;
  attemptedCredits: number;
  earnedCredits: number;
  failedCredits: number;
  totalGradePoints: number;
  courseCount: number;
  passedCount: number;
  failedCount: number;
}

export interface SemesterGradeSummary
  extends GradeSummary {
  semester: string;
}

export function validateGradeRecord(
  record: GradeRecord
): void {
  if (
    !record.id?.trim() ||
    !record.semester?.trim() ||
    !record.course_code?.trim() ||
    !record.course_title?.trim()
  ) {
    throw new Error(
      "Semester, course code and course title are required."
    );
  }

  if (
    !Number.isFinite(record.credits) ||
    record.credits < 0 ||
    record.credits > 100
  ) {
    throw new Error("Invalid course credits.");
  }

  if (!GRADES.includes(record.grade)) {
    throw new Error("Invalid course grade.");
  }

  if (
    record.published_date !== null &&
    !/^\d{4}-\d{2}-\d{2}$/.test(record.published_date)
  ) {
    throw new Error("Use YYYY-MM-DD for published date.");
  }
}
