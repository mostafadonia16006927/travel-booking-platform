"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { api } from "@/api/axios";
import {
  BlogFrame,
  field,
  Notice,
  primary,
  secondary,
} from "../components/BlogUi";
import { blogError, postPath, postsPath } from "../contract";
import { useBlogViewer } from "../useBlogViewer";

const maxFiles = 5;
const maxBytes = 5 * 1024 * 1024;

export default function CreatePostPage() {
  const viewer = useBlogViewer();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tagEntry, setTagEntry] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [remaining, setRemaining] = useState<File[]>([]);
  const [postId, setPostId] = useState("");
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || complete || !viewer.isTraveler) return;
    const tags = [
      ...new Set(
        tagEntry
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      ),
    ];
    if (!postId && (!title.trim() || !body.trim()))
      return setError("Enter a title and post content.");
    if (tags.length > 5 || tags.some((tag) => [...tag].length > 30))
      return setError(
        "Use up to five tags, with at most 30 characters per tag.",
      );
    if (
      remaining.length > maxFiles ||
      remaining.some(
        (file) =>
          !["image/jpeg", "image/png"].includes(file.type) ||
          file.size === 0 ||
          file.size > maxBytes,
      )
    ) {
      return setError(
        "Choose up to five JPG or PNG images of 5 MB or less each.",
      );
    }
    setBusy(true);
    setError("");
    let id = postId;
    try {
      if (!id) {
        const { data } = await api.post<{ _id: string }>(postsPath, {
          title: title.trim(),
          body: body.trim(),
          tags,
          status,
        });
        id = data._id;
        if (!id) {
          setComplete(true);
          setError(
            "The server accepted the post but did not return its ID. Check the blog before creating it again.",
          );
          return;
        }
        setPostId(id);
      }
      for (const [index, file] of remaining.entries()) {
        const form = new FormData();
        form.append("image", file);
        await api.post(`${postPath(id)}/images`, form);
        setRemaining(remaining.slice(index + 1));
      }
      setComplete(true);
    } catch (err) {
      const message = blogError(
        err,
        id ? "An image upload failed." : "Could not save the post.",
      );
      setError(
        id
          ? `The post is saved. ${message} Retry to upload the remaining images.`
          : message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <BlogFrame>
      <Link href="/blog" className="text-teal-900 underline underline-offset-4">
        Back to blog
      </Link>
      <h1 className="text-4xl font-semibold tracking-tight">Write a post</h1>
      {viewer.loading ? (
        <Notice>Checking your account…</Notice>
      ) : !viewer.isTraveler ? (
        <Notice>A traveler account is required to create a post.</Notice>
      ) : complete ? (
        <div className="space-y-3">
          <Notice error={Boolean(error)}>
            {error || (status === "draft" ? "Draft saved." : "Post published.")}
          </Notice>
          {postId && status === "published" && (
            <Link
              className={secondary}
              href={`/blog/${encodeURIComponent(postId)}`}
            >
              View post
            </Link>
          )}
        </div>
      ) : (
        <form
          onSubmit={save}
          className="max-w-3xl space-y-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-8"
        >
          {error && <Notice error>{error}</Notice>}
          <fieldset
            disabled={busy || Boolean(postId)}
            className="space-y-4 disabled:opacity-70"
          >
            <label className="block font-medium">
              Title
              <input
                className={field}
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>
            <label className="block font-medium">
              Post content
              <textarea
                className={field}
                rows={8}
                required
                value={body}
                onChange={(event) => setBody(event.target.value)}
              />
            </label>
            <label className="block font-medium">
              Tags (comma-separated)
              <input
                className={field}
                value={tagEntry}
                onChange={(event) => setTagEntry(event.target.value)}
              />
            </label>
            <label className="block font-medium">
              Status
              <select
                className={field}
                value={status}
                onChange={(event) =>
                  setStatus(
                    event.target.value === "published" ? "published" : "draft",
                  )
                }
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </label>
            <label className="block font-medium">
              Images (optional)
              <input
                className={field}
                type="file"
                accept="image/jpeg,image/png"
                multiple
                onChange={(event) =>
                  setRemaining(Array.from(event.target.files ?? []))
                }
              />
            </label>
          </fieldset>
          <p className="text-sm text-stone-600">
            {postId
              ? `${remaining.length} images left to upload.`
              : "Up to five JPG or PNG images, 5 MB each."}
          </p>
          <button className={primary} type="submit" disabled={busy}>
            {busy
              ? "Saving…"
              : postId
                ? "Retry images"
                : status === "draft"
                  ? "Save draft"
                  : "Publish post"}
          </button>
        </form>
      )}
    </BlogFrame>
  );
}
