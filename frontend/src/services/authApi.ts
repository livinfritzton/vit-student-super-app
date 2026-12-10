import { API_BASE_URL } from "./api";

export type StudentType =
  | "college_bus"
  | "hosteller"
  | "own_transport";

export interface BusAssignment {
  student_id: string;
  route_number: number;
  boarding_point: string | null;
  pickup_time: string | null;
  dispersal_time: string | null;
}

export interface HostelAssignment {
  student_id: string;
  hostel_block: string;
  room_number: string | null;
  room_type: string | null;
  floor: number | null;
  mess_type: string | null;
}

export interface StudentProfile {
  id: string;
  registration_number: string;
  name: string;
  programme: string;
  branch_code: string;
  school: string;
  campus: string;
  admission_year: number;
  year: number;
  semester: number;
  student_type: StudentType;
  is_demo: boolean;
  bus_assignment: BusAssignment | null;
  hostel_assignment: HostelAssignment | null;
}

export interface DemoAccount {
  registration_number: string;
  name: string;
  branch_code: string;
  year: number;
  student_type: StudentType;
}

interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  student: StudentProfile;
}

export interface AuthSession {
  accessToken: string;
  expiresAt: number;
  student: StudentProfile;
}

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "AuthError";
  }
}

let session: AuthSession | null = null;

let generation = 0;

const listeners = new Set<() => void>();

function notifySessionChange(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeToSession(
  listener: () => void
): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function clearSession(): void {
  generation += 1;
  session = null;
  notifySessionChange();
}

export function getSession(): AuthSession | null {
  if (!session || Date.now() >= session.expiresAt) {
    return null;
  }

  return session;
}

export function getCurrentStudent(): StudentProfile | null {
  return getSession()?.student ?? null;
}

export function requireSession(): AuthSession {
  const current = getSession();

  if (!current) {
    if (session) {
      clearSession();
    }

    throw new AuthError(
      "Your session has expired. Please log in again.",
      401
    );
  }

  return current;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 10000);

  try {
    const headers = new Headers(options.headers);

    if (options.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        ...options,
        headers,
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      let message = `Request failed (${response.status})`;

      try {
        const body = await response.json();

        if (typeof body.detail === "string") {
          message = body.detail;
        }
      } catch {
        // Preserve the original error message.
      }

      throw new AuthError(message, response.status);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getDemoAccounts(): Promise<DemoAccount[]> {
  return request<DemoAccount[]>("/auth/demo/accounts");
}

export async function loginDemo(
  registrationNumber: string,
  password: string
): Promise<AuthSession> {
  if (getSession()) {
    throw new Error("Log out before signing in again.");
  }

  const attempt = ++generation;

  const result = await request<LoginResponse>(
    "/auth/demo/login",
    {
      method: "POST",
      body: JSON.stringify({
        registration_number:
          registrationNumber.trim().toUpperCase(),
        password,
      }),
    }
  );

  if (attempt !== generation) {
    await request("/auth/logout", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${result.access_token}`,
      },
    }).catch(() => undefined);

    throw new Error("Login attempt cancelled.");
  }

  if (
    !result.access_token ||
    !result.student?.id ||
    !Number.isFinite(result.expires_in) ||
    result.expires_in <= 0
  ) {
    throw new Error("Invalid authentication response.");
  }

  session = {
    accessToken: result.access_token,
    expiresAt: Date.now() + result.expires_in * 1000,
    student: result.student,
  };

  notifySessionChange();

  return session;
}

export async function authenticatedRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const current = requireSession();
  const requestGeneration = generation;

  const headers = new Headers(options.headers);

  headers.set(
    "Authorization",
    `Bearer ${current.accessToken}`
  );

  try {
    const result = await request<T>(path, {
      ...options,
      headers,
    });

    if (
      generation !== requestGeneration ||
      !getSession()
    ) {
      throw new AuthError(
        "The active session has changed.",
        401
      );
    }

    return result;
  } catch (error) {
    if (
      error instanceof AuthError &&
      error.status === 401 &&
      generation === requestGeneration
    ) {
      clearSession();
    }

    throw error;
  }
}

export async function refreshStudentProfile(): Promise<StudentProfile> {
  const current = requireSession();

  const student =
    await authenticatedRequest<StudentProfile>("/auth/me");

  if (
    session !== current ||
    student.id !== current.student.id
  ) {
    throw new Error("Student identity changed.");
  }

  session = {
    ...current,
    student,
  };

  notifySessionChange();

  return student;
}

export async function logout(): Promise<void> {
  const current = session;

  clearSession();

  if (!current) {
    return;
  }

  await request("/auth/logout", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${current.accessToken}`,
    },
  });
}
