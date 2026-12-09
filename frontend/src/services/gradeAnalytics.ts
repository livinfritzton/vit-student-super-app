import {
  GradeRecord,
  GradeSummary,
  SemesterGradeSummary,
  GRADE_POINTS,
  validateGradeRecord,
} from "../types/grades";

import type { Grade } from "./cgpaApi";

function round(value: number): number {
  return Math.round(
    (value + Number.EPSILON) * 100
  ) / 100;
}

export function calculateGradeSummary(
  records: GradeRecord[]
): GradeSummary {
  let attemptedCredits = 0;
  let earnedCredits = 0;
  let failedCredits = 0;
  let totalGradePoints = 0;
  let passedCount = 0;
  let failedCount = 0;

  for (const record of records) {
    validateGradeRecord(record);

    const points = GRADE_POINTS[record.grade];

    attemptedCredits += record.credits;

    totalGradePoints +=
      record.credits * points;

    if (record.grade === "F") {
      failedCredits += record.credits;
      failedCount++;
    } else {
      earnedCredits += record.credits;
      passedCount++;
    }
  }

  return {
    gpa:
      attemptedCredits > 0
        ? round(totalGradePoints / attemptedCredits)
        : null,

    attemptedCredits: round(attemptedCredits),
    earnedCredits: round(earnedCredits),
    failedCredits: round(failedCredits),
    totalGradePoints: round(totalGradePoints),
    courseCount: records.length,
    passedCount,
    failedCount,
  };
}

export function calculateSemesterGrades(
  records: GradeRecord[]
): SemesterGradeSummary[] {
  const groups = new Map<string, GradeRecord[]>();

  for (const record of records) {
    const group = groups.get(record.semester) ?? [];

    group.push(record);

    groups.set(record.semester, group);
  }

  return Array.from(groups.entries()).map(
    ([semester, courses]) => ({
      semester,
      ...calculateGradeSummary(courses),
    })
  );
}

export function getGradeDistribution(
  records: GradeRecord[]
): Record<Grade, number> {
  const distribution: Record<Grade, number> = {
    S: 0,
    A: 0,
    B: 0,
    C: 0,
    D: 0,
    E: 0,
    F: 0,
  };

  for (const record of records) {
    validateGradeRecord(record);
    distribution[record.grade]++;
  }

  return distribution;
}

export function getGradeCreditDistribution(
  records: GradeRecord[]
): Record<Grade, number> {
  const distribution: Record<Grade, number> = {
    S: 0,
    A: 0,
    B: 0,
    C: 0,
    D: 0,
    E: 0,
    F: 0,
  };

  for (const record of records) {
    validateGradeRecord(record);

    distribution[record.grade] += record.credits;
  }

  return distribution;
}

export function getRepeatedCourseCodes(
  records: GradeRecord[]
): string[] {
  const counts = new Map<string, number>();

  for (const record of records) {
    const code = record.course_code.trim().toUpperCase();

    counts.set(code, (counts.get(code) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count > 1)
    .map(([code]) => code);
}
