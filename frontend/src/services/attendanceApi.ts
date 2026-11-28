import { API_BASE_URL } from "./api";

export interface CourseInput {
  course_name: string;
  course_code: string;
  slot: string;
  course_type: "Theory" | "Lab";
  initial_attended: number;
  initial_total: number;
  target: number;
}

export interface AttendanceCourse extends CourseInput {
  id: number;
  source: string;
  attended: number;
  total: number;
  absent: number;
  percentage: number | null;
  can_miss: number;
  must_attend: number | null;
  meets_target: boolean | null;
}

export type AttendanceStatus =
  "present" | "absent" | "cancelled";

export interface AttendanceEntry {
  id: number;
  course_id: number;
  date: string;
  status: AttendanceStatus;
  created_at: string;
}

async function request<T>(
  path: string,
  method = "GET",
  body?: unknown
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}/attendance${path}`,
    {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: body === undefined
        ? undefined
        : JSON.stringify(body)
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : JSON.stringify(data.detail || data)
    );
  }

  return data as T;
}

export function getAttendanceCourses() {
  return request<AttendanceCourse[]>("/courses");
}

export function addAttendanceCourse(data: CourseInput) {
  return request<AttendanceCourse>(
    "/courses", "POST", data
  );
}

export function markAttendance(
  id: number,
  date: string,
  status: AttendanceStatus
) {
  return request<AttendanceCourse>(
    `/courses/${id}/mark`,
    "POST",
    { date, status }
  );
}

export function getAttendanceHistory(id: number) {
  return request<AttendanceEntry[]>(
    `/courses/${id}/history`
  );
}

export function updateAttendanceTarget(
  id: number,
  target: number
) {
  return request<AttendanceCourse>(
    `/courses/${id}/target`,
    "PATCH",
    { target }
  );
}

export function deleteAttendanceEntry(id: number) {
  return request<AttendanceCourse>(
    `/entries/${id}`, "DELETE"
  );
}

export function deleteAttendanceCourse(id: number) {
  return request<{ message: string }>(
    `/courses/${id}`, "DELETE"
  );
}
