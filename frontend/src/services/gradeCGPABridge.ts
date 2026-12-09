import { loadGradeRecords } from "./gradeStorage";

import {
  calculateGradeSummary,
  getRepeatedCourseCodes,
} from "./gradeAnalytics";

import { GRADE_POINTS } from "../types/grades";

export interface RecordedCGPABaseline {
  cgpa: number | null;
  attemptedCredits: number;
  earnedCredits: number;
  totalGradePoints: number;
  courseCount: number;
  semesterCount: number;
  repeatedCourses: string[];
  hasFailedCourses: boolean;
  eligible: boolean;
  reason: string | null;
}

export interface LocalPredictionInput {
  upcomingCredits: number;
  expectedSGPA: number;
  targetCGPA: number;
}

export interface LocalPredictionResult {
  currentCGPA: number;
  projectedCGPA: number;
  requiredSGPA: number;
  maximumPossibleCGPA: number;
  minimumPossibleCGPA: number;
  targetAchievable: boolean;
  totalCredits: number;
}

export async function getRecordedCGPABaseline():
  Promise<RecordedCGPABaseline> {

  const records = await loadGradeRecords();

  const summary = calculateGradeSummary(records);

  const repeatedCourses =
    getRepeatedCourseCodes(records);

  const exactPoints = records.reduce(
    (total, record) =>
      total +
      record.credits * GRADE_POINTS[record.grade],
    0
  );

  const exactCredits = records.reduce(
    (total, record) => total + record.credits,
    0
  );

  let reason: string | null = null;

  if (exactCredits <= 0) {
    reason = "No credit-bearing grades recorded.";
  } else if (repeatedCourses.length > 0) {
    reason =
      "Repeated courses require official credit-rule verification.";
  } else if (summary.failedCount > 0) {
    reason =
      "Failed courses require official GPA-rule verification.";
  }

  return {
    cgpa: exactCredits > 0
      ? exactPoints / exactCredits
      : null,

    attemptedCredits: exactCredits,
    earnedCredits: summary.earnedCredits,
    totalGradePoints: exactPoints,
    courseCount: records.length,

    semesterCount: new Set(
      records.map(item => item.semester)
    ).size,

    repeatedCourses,
    hasFailedCourses: summary.failedCount > 0,
    eligible: reason === null,
    reason,
  };
}

export function predictFromRecordedGrades(
  baseline: RecordedCGPABaseline,
  input: LocalPredictionInput
): LocalPredictionResult {

  if (!baseline.eligible || baseline.cgpa === null) {
    throw new Error(
      baseline.reason ??
      "Recorded GPA is unavailable."
    );
  }

  const {
    upcomingCredits,
    expectedSGPA,
    targetCGPA,
  } = input;

  if (
    !Number.isFinite(upcomingCredits) ||
    upcomingCredits <= 0
  ) {
    throw new Error(
      "Upcoming credits must be greater than zero."
    );
  }

  if (
    !Number.isFinite(expectedSGPA) ||
    expectedSGPA < 0 ||
    expectedSGPA > 10
  ) {
    throw new Error(
      "Expected SGPA must be between 0 and 10."
    );
  }

  if (
    !Number.isFinite(targetCGPA) ||
    targetCGPA < 0 ||
    targetCGPA > 10
  ) {
    throw new Error(
      "Target CGPA must be between 0 and 10."
    );
  }

  const totalCredits =
    baseline.attemptedCredits + upcomingCredits;

  const projectedCGPA =
    (
      baseline.totalGradePoints +
      expectedSGPA * upcomingCredits
    ) / totalCredits;

  const requiredSGPA = Math.max(
    0,
    (
      targetCGPA * totalCredits -
      baseline.totalGradePoints
    ) / upcomingCredits
  );

  const maximumPossibleCGPA =
    (
      baseline.totalGradePoints +
      10 * upcomingCredits
    ) / totalCredits;

  const minimumPossibleCGPA =
    baseline.totalGradePoints / totalCredits;

  return {
    currentCGPA: baseline.cgpa,
    projectedCGPA,
    requiredSGPA,
    maximumPossibleCGPA,
    minimumPossibleCGPA,
    targetAchievable: requiredSGPA <= 10 + 1e-9,
    totalCredits,
  };
}
