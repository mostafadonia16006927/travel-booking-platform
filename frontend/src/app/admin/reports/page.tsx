"use client";

import { useEffect, useState } from "react";
import {
  BlogFrame,
  Notice,
  Pagination,
  secondary,
} from "../../blog/components/BlogUi";
import { blogError, displayDate } from "../../blog/contract";
import { useBlogViewer } from "../../blog/useBlogViewer";
import {
  listReports,
  moderationActions,
  resolveReport,
  type ModerationAction,
  type Report,
} from "./moderation";

function ReportQueue() {
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [queue, setQueue] = useState<Awaited<ReturnType<typeof listReports>>>();
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    listReports(page, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setQueue(result);
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setLoadError(
            blogError(
              err,
              "Could not load reports. Check the reports API contract.",
            ),
          );
      });
    return () => controller.abort();
  }, [page, refresh]);

  function changePage(next: number) {
    setQueue(undefined);
    setLoadError("");
    setPage(next);
  }

  async function moderate(report: Report, action: ModerationAction) {
    if (busy) return;
    if (
      action !== "dismiss" &&
      !window.confirm(
        `${action === "hide" ? "Hide" : "Delete"} the reported ${report.targetType}?`,
      )
    )
      return;
    setBusy(true);
    setActionError("");
    setStatus("");
    try {
      await resolveReport(report._id, action);
      setStatus("Report resolved.");
      setQueue(undefined);
      if (queue?.items.length === 1 && page > 1) setPage(page - 1);
      else setRefresh((count) => count + 1);
    } catch (err) {
      setActionError(blogError(err, "Could not resolve this report."));
    } finally {
      setBusy(false);
    }
  }

  const items =
    queue?.items.filter(
      (report) =>
        report.targetType === "post" || report.targetType === "comment",
    ) ?? [];

  return (
    <section aria-label="Moderation queue" className="space-y-4">
      {status && <Notice>{status}</Notice>}
      {actionError && <Notice error>{actionError}</Notice>}
      {loadError ? (
        <div className="space-y-3">
          <Notice error>{loadError}</Notice>
          <button
            className={secondary}
            onClick={() => {
              setLoadError("");
              setRefresh((count) => count + 1);
            }}
          >
            Retry
          </button>
        </div>
      ) : !queue ? (
        <Notice>Loading reports…</Notice>
      ) : (
        <>
          {items.length ? (
            <ul className="space-y-3">
              {items.map((report) => (
                <li
                  key={report._id}
                  className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5"
                >
                  <h2 className="break-all font-semibold capitalize">
                    {report.targetType} · {report.targetId}
                  </h2>
                  <p className="text-sm text-stone-600">
                    {displayDate(report.createdAt)}
                  </p>
                  <p className="whitespace-pre-wrap break-words">
                    {report.reason}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {moderationActions.map((action) => (
                      <button
                        key={action}
                        disabled={busy}
                        className={`${secondary} capitalize`}
                        onClick={() => void moderate(report, action)}
                      >
                        {action}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Notice>No reported posts or comments on this page.</Notice>
          )}
          <Pagination
            page={page}
            size={queue.pageSize}
            total={queue.total}
            onChange={(next) => {
              if (!busy) changePage(next);
            }}
          />
        </>
      )}
    </section>
  );
}

export default function ReportsPage() {
  const viewer = useBlogViewer();
  return (
    <BlogFrame>
      <h1 className="text-4xl font-semibold tracking-tight">
        Community reports
      </h1>
      {viewer.loading ? (
        <Notice>Checking your account…</Notice>
      ) : viewer.isAdmin ? (
        <ReportQueue />
      ) : (
        <Notice error>Administrator access is required.</Notice>
      )}
    </BlogFrame>
  );
}
