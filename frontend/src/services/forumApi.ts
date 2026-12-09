import { API_BASE_URL } from "./api";

export const FORUM_CATEGORIES = [
  "Academic Doubts",
  "Study Resources",
  "Lost & Found",
  "Borrow & Lend",
  "Campus Help",
  "General Discussion",
] as const;

export type ForumCategory =
  typeof FORUM_CATEGORIES[number];

export type ForumSort = "latest" | "popular";

export interface ForumPost {
  id: number;
  category: ForumCategory;
  title: string;
  content: string;
  author: string;
  created_at: string;
  votes: number;
  reply_count: number;
  is_demo: boolean;
}

export interface ForumReply {
  id: number;
  post_id: number;
  author: string;
  content: string;
  created_at: string;
  is_demo: boolean;
}

export interface ForumCategoriesResponse {
  categories: ForumCategory[];
  demo_mode: boolean;
}

async function request<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    10000
  );

  try {
    const response = await fetch(
      `${API_BASE_URL}/forum${path}`,
      {
        method: "GET",
        signal: controller.signal,
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `Forum API error (${response.status})`
      );
    }

    return await response.json() as T;
  } finally {
    clearTimeout(timeout);
  }
}

export function getForumCategories() {
  return request<ForumCategoriesResponse>(
    "/categories"
  );
}

export function getForumPosts(options?: {
  category?: ForumCategory;
  search?: string;
  sort?: ForumSort;
  offset?: number;
  limit?: number;
}) {
  const params = new URLSearchParams();

  if (options?.category) {
    params.set("category", options.category);
  }

  if (options?.search?.trim()) {
    params.set("search", options.search.trim());
  }

  params.set("sort", options?.sort ?? "latest");
  params.set("offset", String(options?.offset ?? 0));
  params.set("limit", String(options?.limit ?? 20));

  return request<ForumPost[]>(
    `/posts?${params.toString()}`
  );
}

export function getForumPost(id: number) {
  return request<ForumPost>(`/posts/${id}`);
}

export function getForumReplies(postId: number) {
  return request<ForumReply[]>(
    `/posts/${postId}/replies`
  );
}
