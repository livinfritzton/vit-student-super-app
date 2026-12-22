import { authenticatedRequest, AuthError } from "./authApi";
import type { CGPASnapshot } from "./academicApi";

export interface Cumulative extends CGPASnapshot {
  status: string;
  synced_at: string | null;
  grade_counts: Record<string, number> | null;
}
export interface Semester {
  provisional_sgpa: number | null;
  graded_credits: number;
  published_courses: number;
  excluded_courses: unknown[];
}
export const cumulative = () => authenticatedRequest<Cumulative>("/academic/cgpa");
export const upload = (html: string) => authenticatedRequest<Cumulative & {saved:boolean}>(
  "/academic/import-cgpa-html", {method:"POST", body:JSON.stringify({html})}
);
export async function semester(id:string) {
  try {
    return await authenticatedRequest<Semester>("/academic/sgpa?semester_id="+encodeURIComponent(id));
  } catch(e) {
    if (e instanceof AuthError && e.status === 404) return null;
    throw e;
  }
}
