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

export interface RegisteredCourse extends AcademicCourse {
  credits: number | null;
  venue: string;
  category: string;
}

export interface TimetableEntry {
  course: AcademicCourse;
  day: string;
  start_time: string;
  end_time: string;
  venue: string;
}

export interface AssessmentMark {
  title: string;
  maximum_mark: number;
  scored_mark: number | null;
  weightage_percent: number | null;
  status: string;
}

export interface CourseMarks {
  course: AcademicCourse;
  assessments: AssessmentMark[];
}

export interface CourseGrade {
  course_code: string;
  course_name: string;
  credits: number;
  grade: string;
}

export interface CGPASnapshot {
  cgpa: number | null;
  credits_earned: number | null;
  credits_registered: number | null;
}

export interface ExamSnapshot {
  course_code: string;
  course_name: string;
  class_id: string;
  exam_type: string;
  exam_date: string;
  exam_time: string;
  reporting_time: string;
  venue: string;
  seat_number: string;
  slot: string;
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
  registered_courses: RegisteredCourse[];
  timetable: TimetableEntry[];
  marks: CourseMarks[];
  grades: CourseGrade[];
  cgpa: CGPASnapshot | null;
  examinations: ExamSnapshot[];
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
export interface AttendanceImportResponse {
  message: string;
  revision: number;
  courses_imported: number;
}

export async function importAttendanceHTML(
  semesterId: string,
  html: string
): Promise<AttendanceImportResponse> {
  return authenticatedRequest<AttendanceImportResponse>(
    "/academic/import-attendance-html",
    {
      method: "POST",
      body: JSON.stringify({
        semester_id: semesterId,
        html,
      }),
    }
  );
}


export function importMarksHTML(semesterId: string, html: string) {
  return authenticatedRequest<AttendanceImportResponse & { assessments_imported: number }>(
    "/academic/import-marks-html",
    { method: "POST", body: JSON.stringify({ semester_id: semesterId, html }) }
  );
}

export function importGradesHTML(semesterId: string, html: string) {
  return authenticatedRequest<AttendanceImportResponse>(
    "/academic/import-grades-html",
    { method: "POST", body: JSON.stringify({ semester_id: semesterId, html }) }
  );
}
