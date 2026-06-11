"use client";

import type { ListMeta } from "@/lib/types";

export function Pagination({
  meta,
  onPage,
}: {
  meta: ListMeta;
  onPage: (page: number) => void;
}) {
  if (meta.totalPages <= 1) return null;

  const btn =
    "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium transition enabled:hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:enabled:hover:bg-zinc-800";

  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Pagination">
      <button type="button" className={btn} disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
        Previous
      </button>
      <span className="text-sm text-zinc-500 dark:text-zinc-400">
        Page {meta.page} of {meta.totalPages} · {meta.total} task{meta.total === 1 ? "" : "s"}
      </span>
      <button
        type="button"
        className={btn}
        disabled={meta.page >= meta.totalPages}
        onClick={() => onPage(meta.page + 1)}
      >
        Next
      </button>
    </nav>
  );
}
