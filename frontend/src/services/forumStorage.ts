import { createStudentStorage } from "./studentStorage";
import {
  ForumPost,
  ForumReply,
} from "./forumApi";

const STORAGE_KEY = "@vitss/forum/demo/v1";

export const REPORT_REASONS = [
  "Spam",
  "Harassment",
  "Personal information",
  "Inappropriate content",
  "Misinformation",
  "Other",
] as const;

export type ReportReason =
  typeof REPORT_REASONS[number];

export interface LocalReport {
  postId: number;
  reason: ReportReason;
  createdAt: string;
}

export interface ForumLocalState {
  posts: ForumPost[];
  replies: ForumReply[];
  votes: number[];
  bookmarks: number[];
  reports: LocalReport[];
  blockedAuthors: string[];
}

export function emptyForumState(): ForumLocalState {
  return {
    posts: [],
    replies: [],
    votes: [],
    bookmarks: [],
    reports: [],
    blockedAuthors: [],
  };
}

export async function loadForumState():
  Promise<ForumLocalState> {

  const storage = createStudentStorage();
  const raw = await storage.getItem(STORAGE_KEY);

  if (!raw) {
    return emptyForumState();
  }

  const parsed = JSON.parse(raw);
  const initial = emptyForumState();

  return {
    posts: Array.isArray(parsed.posts)
      ? parsed.posts : initial.posts,

    replies: Array.isArray(parsed.replies)
      ? parsed.replies : initial.replies,

    votes: Array.isArray(parsed.votes)
      ? parsed.votes : initial.votes,

    bookmarks: Array.isArray(parsed.bookmarks)
      ? parsed.bookmarks : initial.bookmarks,

    reports: Array.isArray(parsed.reports)
      ? parsed.reports : initial.reports,

    blockedAuthors: Array.isArray(parsed.blockedAuthors)
      ? parsed.blockedAuthors : initial.blockedAuthors,
  };
}

export async function saveForumState(
  state: ForumLocalState
): Promise<void> {
  const storage = createStudentStorage();
  await storage.setItem(
    STORAGE_KEY,
    JSON.stringify(state)
  );
}

export function toggleForumItem(
  items: number[],
  id: number
): number[] {
  return items.includes(id)
    ? items.filter(item => item !== id)
    : [...items, id];
}

export function createLocalId(): number {
  return -(Date.now() * 1000 +
    Math.floor(Math.random() * 1000));
}

export async function resetForumState(): Promise<void> {
  const storage = createStudentStorage();
  await storage.removeItem(STORAGE_KEY);
}
