import { authenticatedRequest } from "./authApi";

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
  return authenticatedRequest<T>(
    "/cgpa" + path,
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
