import Link from "next/link";
import { displayDate, type PostSummary } from "../contract";

export default function PostCard({
  post,
  onTag,
}: {
  post: PostSummary;
  onTag: (tag: string) => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <p className="text-sm text-stone-600">
        {post.author?.name || "Traveler"} · {displayDate(post.createdAt)}
      </p>
      <h2 className="text-xl font-semibold">
        <Link
          className="decoration-teal-700 underline-offset-4 hover:underline"
          href={`/blog/${encodeURIComponent(post._id)}`}
        >
          {post.title}
        </Link>
      </h2>
      <p className="grow whitespace-pre-line break-words text-stone-700">
        {post.excerpt}
      </p>
      <div className="flex flex-wrap gap-2">
        {(post.tags ?? []).map((tag) => (
          <button
            key={tag}
            type="button"
            className="rounded-full bg-teal-50 px-3 py-1 text-sm text-teal-900 hover:bg-teal-100"
            onClick={() => onTag(tag)}
          >
            {tag}
          </button>
        ))}
      </div>
      <p className="text-sm text-stone-600">
        {post.likeCount} likes · {post.commentCount} comments
      </p>
    </article>
  );
}
