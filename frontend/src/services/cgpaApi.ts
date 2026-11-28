import { API_BASE_URL } from "./api";

export type Grade = "S" | "A" | "B" | "C" | "D" | "E" | "F";

export interface CGPAProfile {
  current_cgpa: number | null;
  completed_credits: number;
  target_cgpa: number;
  configured: boolean;
}

export interface CGPAProfileInput {
  current_cgpa: number;
  completed_credits: number;
  target_cgpa: number;
}

export interface SubjectInput {
  name: string;
  credits: number;
  grade: Grade;
}

export interface SGPAResult {
  sgpa: number;
  total_credits: number;
  total_grade_points: number;
  subjects_count: number;
}

export interface PredictionInput {
  upcoming_credits: number;
  expected_sgpa: number;
  target_cgpa: number;
}

export interface PredictionResult {
  current_cgpa: number | null;
  completed_credits: number;
  upcoming_credits: number;
  expected_sgpa: number;
  projected_cgpa: number;
  target_cgpa: number;
  required_sgpa: number;
  maximum_possible_cgpa: number;
  target_achievable: boolean;
  total_credits: number;
}

async function request<T>(
  path: string,
  method = "GET",
  body?: unknown
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}/cgpa${path}`,
    {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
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

export function getCGPAProfile() {
  return request<CGPAProfile>("/profile");
}

export function saveCGPAProfile(data: CGPAProfileInput) {
  return request<CGPAProfile>(
    "/profile",
    "PUT",
    data
  );
}

export function calculateSGPA(subjects: SubjectInput[]) {
  return request<SGPAResult>(
    "/calculate",
    "POST",
    { subjects }
  );
}

export function predictCGPA(data: PredictionInput) {
  return request<PredictionResult>(
    "/predict",
    "POST",
    data
  );
}
