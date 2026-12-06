import type { ReactNode } from "react";

export const field =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60";
export const primary =
  "rounded-xl bg-teal-800 px-4 py-2.5 font-semibold text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-50";
export const secondary =
  "rounded-xl border border-stone-300 bg-white px-4 py-2.5 font-medium text-stone-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-50";

export function BlogFrame({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-stone-50 px-5 py-10 text-stone-900 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-5xl space-y-8">{children}</div>
    </main>
  );
}

export function Notice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <p
      role={error ? "alert" : "status"}
      className={
        error
          ? "rounded-xl bg-red-50 p-4 text-red-900"
          : "rounded-xl border border-stone-200 bg-white p-4 text-stone-700"
      }
    >
      {children}
    </p>
  );
}

export function Pagination({
  page,
  size,
  total,
  onChange,
}: {
  page: number;
  size: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1 && page === 1) return null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center gap-3">
      <button
        className={secondary}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span className="text-sm text-stone-700">
        Page {page} of {pages}
      </span>
      <button
        className={secondary}
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}
