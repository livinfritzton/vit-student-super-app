import {
  AssessmentMark,
  CourseMarks,
} from "../types/examination";

function round(value: number): number {
  return Math.round(
    (value + Number.EPSILON) * 100
  ) / 100;
}

export function isPosted(
  assessment: AssessmentMark
): boolean {
  return (
    assessment.scored_mark !== null &&
    Number.isFinite(assessment.scored_mark)
  );
}

export function getWeightedMark(
  assessment: AssessmentMark
): number | null {
  if (!isPosted(assessment)) return null;

  // Preserve the official VTOP weighted value.
  if (
    assessment.weightage_mark !== null &&
    Number.isFinite(assessment.weightage_mark)
  ) {
    return assessment.weightage_mark;
  }

  const score = assessment.scored_mark!;
  const maximum = assessment.max_mark;
  const weight = assessment.weightage_percent;

  if (
    !Number.isFinite(maximum) ||
    !Number.isFinite(weight) ||
    maximum <= 0 ||
    score < 0 ||
    score > maximum ||
    weight < 0 ||
    weight > 100
  ) {
    return null;
  }

  return round(score / maximum * weight);
}

export function getAssessmentPercentage(
  assessment: AssessmentMark
): number | null {
  if (
    !isPosted(assessment) ||
    !Number.isFinite(assessment.max_mark) ||
    assessment.max_mark <= 0
  ) {
    return null;
  }

  return round(
    assessment.scored_mark! /
    assessment.max_mark * 100
  );
}

export function getClassAverageDifference(
  assessment: AssessmentMark
): number | null {
  if (
    !isPosted(assessment) ||
    assessment.class_average === null ||
    !Number.isFinite(assessment.class_average)
  ) {
    return null;
  }

  return round(
    assessment.scored_mark! -
    assessment.class_average
  );
}

export interface CoursePerformance {
  assessmentCount: number;
  postedCount: number;
  pendingCount: number;
  weightedEarned: number;
  postedWeightage: number;
  totalWeightage: number;
  remainingWeightage: number;
  normalizedPercentage: number | null;
  projectedMaximum: number | null;
  invalidWeightage: boolean;
  uncalculatedCount: number;
}

export function calculateCoursePerformance(
  course: CourseMarks
): CoursePerformance {
  let postedCount = 0;
  let weightedEarned = 0;
  let postedWeightage = 0;
  let totalWeightage = 0;
  let uncalculatedCount = 0;
  let invalidWeightage = false;

  for (const assessment of course.assessments) {
    const weight = assessment.weightage_percent;

    if (
      !Number.isFinite(weight) ||
      weight < 0 ||
      weight > 100
    ) {
      invalidWeightage = true;
      continue;
    }

    totalWeightage += weight;

    if (!isPosted(assessment)) continue;

    postedCount++;

    const earned = getWeightedMark(assessment);

    if (
      earned === null ||
      earned < 0 ||
      earned > weight + 0.01
    ) {
      uncalculatedCount++;
      continue;
    }

    weightedEarned += earned;
    postedWeightage += weight;
  }

  invalidWeightage =
    invalidWeightage || totalWeightage > 100.01;

  const remainingWeightage = Math.max(
    0,
    totalWeightage - postedWeightage
  );

  const normalizedPercentage =
    postedWeightage > 0 &&
    !invalidWeightage &&
    uncalculatedCount === 0
      ? round(
          weightedEarned / postedWeightage * 100
        )
      : null;

  return {
    assessmentCount: course.assessments.length,
    postedCount,
    pendingCount:
      course.assessments.filter(a => !isPosted(a)).length,
    weightedEarned: round(weightedEarned),
    postedWeightage: round(postedWeightage),
    totalWeightage: round(totalWeightage),
    remainingWeightage: round(remainingWeightage),
    normalizedPercentage,
    projectedMaximum:
      !invalidWeightage &&
      uncalculatedCount === 0 &&
      Math.abs(totalWeightage - 100) < 0.01
        ? round(
            weightedEarned + remainingWeightage
          )
        : null,
    invalidWeightage,
    uncalculatedCount,
  };
}

export interface SemesterPerformance {
  courseCount: number;
  assessmentCount: number;
  postedCount: number;
  pendingCount: number;
  weightedEarned: number;
  postedWeightage: number;
  normalizedPercentage: number | null;
  excludedCourseCount: number;
}

export function calculateSemesterPerformance(
  courses: CourseMarks[]
): SemesterPerformance {
  const results = courses.map(
    calculateCoursePerformance
  );

  const valid = results.filter(
    result =>
      !result.invalidWeightage &&
      result.uncalculatedCount === 0
  );

  const weightedEarned = valid.reduce(
    (sum, item) => sum + item.weightedEarned,
    0
  );

  const postedWeightage = valid.reduce(
    (sum, item) => sum + item.postedWeightage,
    0
  );

  return {
    courseCount: courses.length,

    assessmentCount: results.reduce(
      (sum, item) => sum + item.assessmentCount,
      0
    ),

    postedCount: results.reduce(
      (sum, item) => sum + item.postedCount,
      0
    ),

    pendingCount: results.reduce(
      (sum, item) => sum + item.pendingCount,
      0
    ),

    weightedEarned: round(weightedEarned),

    postedWeightage: round(postedWeightage),

    normalizedPercentage:
      postedWeightage > 0
        ? round(
            weightedEarned / postedWeightage * 100
          )
        : null,

    excludedCourseCount:
      results.length - valid.length,
  };
}

export interface TargetResult {
  possible: boolean;
  requiredMarks: number;
  remainingWeightage: number;
  requiredPercentage: number | null;
}

export function calculateCourseTarget(
  course: CourseMarks,
  target: number
): TargetResult | null {
  const performance =
    calculateCoursePerformance(course);

  if (
    !Number.isFinite(target) ||
    target < 0 ||
    target > 100 ||
    performance.invalidWeightage ||
    performance.uncalculatedCount > 0 ||
    Math.abs(performance.totalWeightage - 100) > 0.01
  ) {
    return null;
  }

  const required = Math.max(
    0,
    target - performance.weightedEarned
  );

  const remaining =
    performance.remainingWeightage;

  return {
    possible: required <= remaining + 0.000001,
    requiredMarks: round(required),
    remainingWeightage: remaining,
    requiredPercentage:
      remaining > 0
        ? round(required / remaining * 100)
        : required === 0 ? 0 : null,
  };
}
