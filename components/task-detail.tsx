"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { PriorityBadge, StatusBadge } from "@/components/badges";
import { Modal } from "@/components/modal";
import { Spinner } from "@/components/states";
import { useToast } from "@/components/toast";
import { api, ApiError, downloadAttachment } from "@/lib/api";
import { formatBytes, formatDateTime, formatDueDate } from "@/lib/format";
import type { Activity, Attachment, Task } from "@/lib/types";

const ACTION_LABELS: Record<string, string> = {
  created: "Created",
  updated: "Updated",
  attachment_added: "Attachment added",
  attachment_removed: "Attachment removed",
};

export function TaskDetail({
  task,
  canEdit,
  onClose,
}: {
  task: Task;
  /** false when an admin is viewing someone else's task */
  canEdit: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [attachments, setAttachments] = useState<Attachment[] | null>(null);
  const [activity, setActivity] = useState<Activity[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [att, act] = await Promise.all([
        api<{ attachments: Attachment[] }>(`/api/tasks/${task.id}/attachments`),
        api<{ activity: Activity[] }>(`/api/tasks/${task.id}/activity`),
      ]);
      setAttachments(att.attachments);
      setActivity(act.activity);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Failed to load task details");
    }
  }, [task.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleUpload(file: File) {
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      await api(`/api/tasks/${task.id}/attachments`, { method: "POST", formData });
      toast.push("File attached", "success");
      await load();
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDeleteAttachment(att: Attachment) {
    try {
      await api(`/api/attachments/${att.id}`, { method: "DELETE" });
      setAttachments((list) => (list ? list.filter((a) => a.id !== att.id) : list));
      await load();
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Could not remove the attachment");
    }
  }

  async function handleDownload(att: Attachment) {
    try {
      await downloadAttachment(att.id, att.fileName);
    } catch {
      toast.push("Could not download the file");
    }
  }

  return (
    <Modal title={task.title} onClose={onClose}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
          {task.dueDate && (
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Due {formatDueDate(task.dueDate)}
            </span>
          )}
          {task.ownerEmail && !canEdit && (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
              {task.ownerEmail}
            </span>
          )}
        </div>

        {task.description ? (
          <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-700 dark:text-zinc-300">
            {task.description}
          </p>
        ) : (
          <p className="text-sm italic text-zinc-400 dark:text-zinc-500">No description</p>
        )}

        {loadError && (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
            {loadError}
            <button type="button" onClick={load} className="font-medium underline">
              Retry
            </button>
          </div>
        )}

        {/* Attachments */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Attachments</h3>
            {canEdit && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                {uploading ? <Spinner className="h-4 w-4" /> : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                )}
                {uploading ? "Uploading…" : "Add file"}
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.txt,.md,.doc,.docx"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f);
                  }}
                />
              </label>
            )}
          </div>

          {attachments === null && !loadError ? (
            <Spinner className="h-5 w-5" />
          ) : attachments && attachments.length > 0 ? (
            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {attachments.map((att) => (
                <li key={att.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <button
                    type="button"
                    onClick={() => handleDownload(att)}
                    className="truncate font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    title={`Download ${att.fileName}`}
                  >
                    {att.fileName}
                  </button>
                  <span className="flex shrink-0 items-center gap-3 text-xs text-zinc-400">
                    {formatBytes(att.sizeBytes)}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAttachment(att)}
                        aria-label={`Remove ${att.fileName}`}
                        className="text-zinc-400 transition hover:text-red-600 dark:hover:text-red-400"
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                        </svg>
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            attachments && <p className="text-sm text-zinc-400 dark:text-zinc-500">No attachments</p>
          )}
        </section>

        {/* Activity log */}
        <section>
          <h3 className="mb-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Activity</h3>
          {activity === null && !loadError ? (
            <Spinner className="h-5 w-5" />
          ) : activity && activity.length > 0 ? (
            <ol className="flex flex-col gap-3">
              {activity.map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-400" aria-hidden />
                  <div>
                    <p className="text-zinc-700 dark:text-zinc-300">
                      <span className="font-medium">{a.userName || "Someone"}</span>{" "}
                      <span className="text-zinc-500 dark:text-zinc-400">
                        · {ACTION_LABELS[a.action] ?? a.action}
                      </span>
                    </p>
                    {a.detail && <p className="text-zinc-500 dark:text-zinc-400">{a.detail}</p>}
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">{formatDateTime(a.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            activity && <p className="text-sm text-zinc-400 dark:text-zinc-500">No activity yet</p>
          )}
        </section>
      </div>
    </Modal>
  );
}
