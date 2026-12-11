import axios from "axios";
import { api } from "@/api/axios";

export const postsPath = process.env.NEXT_PUBLIC_M7_POSTS_PATH || "/posts";
export const commentsPath =
  process.env.NEXT_PUBLIC_M7_COMMENTS_PATH || "/comments";
export const reportsPath =
  process.env.NEXT_PUBLIC_M7_REPORTS_PATH || "/reports";
export function postPath(id: string) {
  return `${postsPath}/${encodeURIComponent(id)}`;
}

export function blogError(error: unknown, fallback: string) {
  if (!axios.isAxiosError<{ message?: string | string[] }>(error))
    return fallback;
  if (error.response?.status === 401) return "Sign in to continue.";
  if (error.response?.status === 403)
    return "You do not have permission for this action.";
  const message = error.response?.data?.message;
  return Array.isArray(message) ? message.join(" ") : message || fallback;
}

export type PostSummary = {
  _id: string;
  title: string;
  excerpt: string;
  author?: { name: string } | null;
  createdAt: string;
  tags: string[];
  likeCount: number;
  commentCount: number;
};

export type BlogComment = {
  _id: string;
  authorId: string;
  body: string;
  createdAt: string;
};
export type PostDetail = Omit<PostSummary, "excerpt"> & {
  body: string;
  images: { _id: string; url: string }[];
  comments: BlogComment[];
  commentsPageSize: number;
  liked?: boolean;
};

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

export function imageUrl(path: string) {
  const base = new URL(api.defaults.baseURL || "/", window.location.origin);
  const url = new URL(path, base.origin);
  return ["https:", "http:"].includes(url.protocol) &&
    url.origin === base.origin
    ? url.href
    : "";
}

export function displayDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en", { dateStyle: "medium" });
}

