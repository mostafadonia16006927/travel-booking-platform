"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/api/axios";
import { useDialog } from "@/context/DialogContext";
import { useToast } from "@/context/ToastContext";
import { BlogFrame, Notice, secondary } from "../components/BlogUi";
import CommentSection from "../components/CommentSection";
import {
  blogError,
  displayDate,
  imageUrl,
  postPath,
  type PostDetail,
} from "../contract";
import { useBlogViewer } from "../useBlogViewer";

function PostView({ id }: { id: string }) {
  const viewer = useBlogViewer();
  const { promptDialog } = useDialog();
  const { showToast } = useToast();
  const [post, setPost] = useState<PostDetail>();
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");
  const [likeError, setLikeError] = useState("");
  const [liking, setLiking] = useState(false);
  const [like, setLike] = useState<{ liked: boolean; likeCount: number }>();

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<PostDetail>(postPath(id), {
        params: { page },
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setPost(data);
          setError("");
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(blogError(err, "Could not load this post."));
      });
    return () => controller.abort();
  }, [id, page, refresh]);

  async function changeLike(liked: boolean) {
    if (liking) return;
    setLiking(true);
    setLikeError("");
    try {
      const url = `${postPath(id)}/like`;
      const { data } = liked
        ? await api.post<{ liked: boolean; likeCount: number }>(url)
        : await api.delete<{ liked: boolean; likeCount: number }>(url);
      setLike(data);
    } catch (err) {
      setLikeError(blogError(err, "Could not update your like."));
    } finally {
      setLiking(false);
    }
  }

  async function reportPost() {
    const reason = await promptDialog("Why are you reporting this post?", {
      title: "Report post",
      confirmLabel: "Report",
      placeholder: "Describe the problem…",
    });
    if (!reason) return;
    try {
      await api.post("/reports", {
        contentType: "post",
        contentId: id,
        reason,
      });
      showToast("Report submitted. Thank you.", "success");
    } catch {
      showToast(
        "Could not submit report. You may have already reported this post.",
        "error",
      );
    }
  }

  return (
    <BlogFrame>
      <Link
        href="/blog"
        className="font-medium text-teal-900 underline underline-offset-4"
      >
        Back to blog
      </Link>
      {error ? (
        <div className="space-y-3">
          <Notice error>{error}</Notice>
          <button
            className={secondary}
            onClick={() => {
              setError("");
              setRefresh((count) => count + 1);
            }}
          >
            Retry
          </button>
        </div>
      ) : !post ? (
        <Notice>Loading post…</Notice>
      ) : (
        <>
          <article className="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-8">
            <header className="space-y-3">
              <p className="text-sm text-stone-600">
                {post.author?.name || "Traveler"} ·{" "}
                {displayDate(post.createdAt)}
              </p>
              <h1 className="break-words text-4xl font-semibold tracking-tight">
                {post.title}
              </h1>
              <ul className="flex flex-wrap gap-2">
                {(post.tags ?? []).map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full bg-teal-50 px-3 py-1 text-sm text-teal-900"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </header>
            {post.images?.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {post.images.map((image, index) => {
                  const src = imageUrl(image.url);
                  return (
                    src && (
                      <img
                        key={image._id}
                        src={src}
                        alt={`Photo ${index + 1} from ${post.title}`}
                        loading="lazy"
                        className="max-h-96 w-full rounded-xl object-contain"
                      />
                    )
                  );
                })}
              </div>
            )}
            <p className="whitespace-pre-wrap break-words leading-7">
              {post.body}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <span aria-live="polite">
                {like?.likeCount ?? post.likeCount} likes
              </span>
              {viewer.isTraveler && (
                <>
                  <button
                    className={secondary}
                    disabled={liking || (like?.liked ?? post.liked) === true}
                    onClick={() => void changeLike(true)}
                  >
                    Like
                  </button>
                  <button
                    className={secondary}
                    disabled={liking || (like?.liked ?? post.liked) === false}
                    onClick={() => void changeLike(false)}
                  >
                    Remove like
                  </button>
                  <button className={secondary} onClick={reportPost}>
                    Report post
                  </button>
                </>
              )}
            </div>
            {likeError && <Notice error>{likeError}</Notice>}
          </article>
          <CommentSection
            postId={id}
            comments={post.comments ?? []}
            total={post.commentCount}
            page={page}
            pageSize={post.commentsPageSize || 10}
            onPage={setPage}
            onChange={() => setRefresh((count) => count + 1)}
            canComment={viewer.isTraveler}
            viewerId={viewer.id}
          />
        </>
      )}
    </BlogFrame>
  );
}

function PostFromRoute() {
  const { id } = useParams<{ id: string }>();
  return <PostView key={id} id={id} />;
}

export default function SinglePostPage() {
  return (
    <Suspense
      fallback={
        <BlogFrame>
          <Notice>Loading post…</Notice>
        </BlogFrame>
      }
    >
      <PostFromRoute />
    </Suspense>
  );
}
