"use client";

import { type FormEvent, useState } from "react";
import { api } from "@/api/axios";
import { useDialog } from "@/context/DialogContext";
import { useToast } from "@/context/ToastContext";
import {
  blogError,
  commentsPath,
  displayDate,
  postPath,
  type BlogComment,
} from "../contract";
import { field, Notice, Pagination, primary, secondary } from "./BlogUi";

type Props = {
  postId: string;
  comments: BlogComment[];
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onChange: () => void;
  canComment: boolean;
  viewerId?: string;
};

export default function CommentSection(props: Props) {
  const { confirmDialog, promptDialog } = useDialog();
  const { showToast } = useToast();
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState<string>();
  const [editBody, setEditBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function mutate(action: () => Promise<unknown>, done?: () => void) {
    setBusy(true);
    setError("");
    try {
      await action();
      done?.();
      props.onChange();
    } catch (err) {
      setError(blogError(err, "Could not save your comment changes."));
    } finally {
      setBusy(false);
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !body.trim()) return;
    void mutate(
      () =>
        api.post(`${postPath(props.postId)}/comments`, { body: body.trim() }),
      () => {
        setBody("");
        props.onPage(Math.ceil((props.total + 1) / props.pageSize));
      },
    );
  }

  function edit(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    if (busy || !editBody.trim()) return;
    void mutate(
      () =>
        api.patch(`${commentsPath}/${encodeURIComponent(id)}`, {
          body: editBody.trim(),
        }),
      () => setEditing(undefined),
    );
  }

  async function remove(id: string) {
    if (busy) return;
    const ok = await confirmDialog("Delete this comment?", {
      title: "Delete comment",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    void mutate(
      () => api.delete(`${commentsPath}/${encodeURIComponent(id)}`),
      () => {
        if (props.comments.length === 1 && props.page > 1)
          props.onPage(props.page - 1);
      },
    );
  }

  async function reportComment(id: string) {
    const reason = await promptDialog("Why are you reporting this comment?", {
      title: "Report comment",
      confirmLabel: "Report",
      placeholder: "Describe the problem…",
    });
    if (!reason) return;
    try {
      await api.post("/reports", {
        contentType: "comment",
        contentId: id,
        reason,
      });
      showToast("Report submitted. Thank you.", "success");
    } catch {
      showToast(
        "Could not submit report. You may have already reported this comment.",
        "error",
      );
    }
  }

  return (
    <section
      aria-labelledby="comments-heading"
      className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 sm:p-8"
    >
      <h2 id="comments-heading" className="text-2xl font-semibold">
        Comments ({props.total})
      </h2>
      {error && <Notice error>{error}</Notice>}
      {props.comments.length === 0 && (
        <p className="text-stone-600">No comments on this page.</p>
      )}
      <ul className="divide-y divide-stone-200">
        {props.comments.map((comment) => {
          const mine = props.canComment && comment.authorId === props.viewerId;
          return (
            <li key={comment._id} className="space-y-2 py-4">
              <p className="text-sm text-stone-600">
                {mine ? "You" : "Traveler"} · {displayDate(comment.createdAt)}
              </p>
              {mine && editing === comment._id ? (
                <form
                  onSubmit={(event) => edit(event, comment._id)}
                  className="space-y-2"
                >
                  <label className="block">
                    Edit comment
                    <textarea
                      className={field}
                      required
                      maxLength={500}
                      value={editBody}
                      onChange={(event) => setEditBody(event.target.value)}
                    />
                  </label>
                  <div className="flex gap-2">
                    <button
                      className={primary}
                      disabled={busy || !editBody.trim()}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className={secondary}
                      disabled={busy}
                      onClick={() => setEditing(undefined)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="whitespace-pre-wrap break-words">
                    {comment.body}
                  </p>
                  {mine && (
                    <div className="flex gap-4 text-sm">
                      <button
                        type="button"
                        className="text-teal-900 underline"
                        disabled={busy}
                        onClick={() => {
                          setEditing(comment._id);
                          setEditBody(comment.body);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-red-800 underline"
                        disabled={busy}
                        onClick={() => remove(comment._id)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                  {props.canComment && !mine && (
                    <button
                      type="button"
                      className="text-sm text-red-800 underline"
                      onClick={() => reportComment(comment._id)}
                    >
                      Report
                    </button>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
      <Pagination
        page={props.page}
        size={props.pageSize}
        total={props.total}
        onChange={props.onPage}
      />
      {props.canComment ? (
        <form onSubmit={add} className="space-y-3">
          <label className="block font-medium">
            Add a comment
            <textarea
              className={field}
              rows={3}
              required
              maxLength={500}
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </label>
          <button
            className={primary}
            disabled={busy || !body.trim()}
            type="submit"
          >
            {busy ? "Saving…" : "Post comment"}
          </button>
        </form>
      ) : (
        <p className="text-stone-700">
          A traveler account is required to comment.
        </p>
      )}
    </section>
  );
}