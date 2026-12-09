export const EXAM_TYPES = [
  "CAT1",
  "CAT2",
  "FAT",
  "MT",
  "Lab FAT",
  "Other",
] as const;

export type ExamType = typeof EXAM_TYPES[number];

export interface ExamEntry {
  id: string;
  semester: string;
  exam_type: ExamType;
  course_code: string;
  course_title: string;
  course_type: string;
  class_id: string;
  slot: string;

  exam_date: string | null;
  exam_session: string | null;
  reporting_time: string | null;
  start_time: string | null;
  end_time: string | null;

  venue: string | null;
  seat_location: string | null;
  seat_number: string | null;

  source: "manual" | "import";
  updated_at: string;
}

export interface AssessmentMark {
  id: string;
  mark_title: string;
  max_mark: number;
  weightage_percent: number;
  status: string;

  scored_mark: number | null;
  weightage_mark: number | null;
  class_average: number | null;
  mark_posted_strength: number | null;
  remark: string;
}

export interface CourseMarks {
  id: string;
  semester: string;
  class_number: string;
  course_code: string;
  course_title: string;
  course_type: string;
  course_system: string;
  faculty: string;
  slot: string;
  course_mode: string;

  assessments: AssessmentMark[];
  updated_at: string;
}

export function calculateWeightedMark(
  scored: number,
  maximum: number,
  weightage: number
): number {
  if (
    !Number.isFinite(scored) ||
    !Number.isFinite(maximum) ||
    !Number.isFinite(weightage) ||
    maximum <= 0 ||
    scored < 0 ||
    scored > maximum ||
    weightage < 0 ||
    weightage > 100
  ) {
    throw new Error("Invalid assessment marks.");
  }

  return Math.round(
    (scored / maximum * weightage + Number.EPSILON) * 100
  ) / 100;
}

export function createExaminationId(): string {
  return Date.now().toString(36) + "-" +
    Math.random().toString(36).slice(2, 10);
}
