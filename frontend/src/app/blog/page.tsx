"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { api } from "@/api/axios";
import { blogError, postsPath, type Page, type PostSummary } from "./contract";
import {
  BlogFrame,
  field,
  Notice,
  Pagination,
  primary,
  secondary,
} from "./components/BlogUi";
import PostCard from "./components/PostCard";
import { useBlogViewer } from "./useBlogViewer";

export default function BlogPage() {
  const viewer = useBlogViewer();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ q: "", tag: "", page: 1 });
  const [result, setResult] = useState<Page<PostSummary>>();
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Page<PostSummary>>(postsPath, {
        params: {
          q: filters.q || undefined,
          tag: filters.tag || undefined,
          page: filters.page,
        },
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(blogError(err, "Could not load blog posts."));
      });
    return () => controller.abort();
  }, [filters, refresh]);

  function update(next: typeof filters) {
    setError("");
    setResult(undefined);
    setFilters(next);
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update({ ...filters, q: query.trim(), page: 1 });
  }

  return (
    <BlogFrame>
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Travel blog
          </h1>
          <p className="mt-2 text-stone-600">
            Stories and advice from fellow travelers.
          </p>
        </div>
        {viewer.isTraveler && (
          <Link className={primary} href="/blog/create">
            Write a post
          </Link>
        )}
      </header>
      <form onSubmit={search} className="flex flex-wrap items-end gap-3">
        <label className="min-w-52 grow space-y-1 font-medium">
          <span>Search posts</span>
          <input
            className={field}
            type="search"
            maxLength={200}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <button className={primary} type="submit">
          Search
        </button>
      </form>
      {filters.tag && (
        <button
          className={secondary}
          onClick={() => update({ ...filters, tag: "", page: 1 })}
        >
          Clear tag: {filters.tag}
        </button>
      )}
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
      ) : !result ? (
        <Notice>Loading posts…</Notice>
      ) : (
        <>
          {result.items.length ? (
            <section
              aria-label="Blog posts"
              className="grid gap-4 sm:grid-cols-2"
            >
              {result.items.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onTag={(tag) => update({ ...filters, tag, page: 1 })}
                />
              ))}
            </section>
          ) : (
            <Notice>No posts match your filters.</Notice>
          )}
          <Pagination
            page={filters.page}
            size={result.pageSize}
            total={result.total}
            onChange={(page) => update({ ...filters, page })}
          />
        </>
      )}
    </BlogFrame>
  );
}
