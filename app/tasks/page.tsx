"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { inputClass, primaryButtonClass } from "@/components/form-field";
import { Header } from "@/components/header";
import { Pagination } from "@/components/pagination";
import { EmptyState, ErrorState, FullPageSpinner, Spinner } from "@/components/states";
import { TaskCard } from "@/components/task-card";
import { TaskDetail } from "@/components/task-detail";
import { TaskForm } from "@/components/task-form";
import { useToast } from "@/components/toast";
import { api, ApiError, API_URL, getToken } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { ListMeta, Task, TaskInput, TaskStatus } from "@/lib/types";

const PAGE_SIZE = 8;

interface Filters {
  status: string;
  search: string;
  priority: string;
  sortBy: string;
  order: string;
  page: number;
  scope: "mine" | "all";
}

const SORT_OPTIONS = [
  { value: "created_at:desc", label: "Newest first" },
  { value: "created_at:asc", label: "Oldest first" },
  { value: "due_date:asc", label: "Due date (soonest)" },
  { value: "due_date:desc", label: "Due date (latest)" },
  { value: "priority:desc", label: "Priority (high → low)" },
  { value: "priority:asc", label: "Priority (low → high)" },
];

export default function TasksPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [filters, setFilters] = useState<Filters>({
    status: "",
    search: "",
    priority: "",
    sortBy: "created_at",
    order: "desc",
    page: 1,
    scope: "mine",
  });
  const [searchInput, setSearchInput] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [detail, setDetail] = useState<Task | null>(null);
  const [liveTick, setLiveTick] = useState(0);

  // Redirect to login when there is no session.
  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  // Debounce the search box into the filters.
  useEffect(() => {
    const t = setTimeout(() => {
      const search = searchInput.trim();
      setFilters((f) => (f.search === search ? f : { ...f, search, page: 1 }));
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (filters.status) p.set("status", filters.status);
    if (filters.search) p.set("search", filters.search);
    if (filters.priority) p.set("priority", filters.priority);
    p.set("sortBy", filters.sortBy);
    p.set("order", filters.order);
    p.set("page", String(filters.page));
    p.set("limit", String(PAGE_SIZE));
    if (filters.scope === "all") p.set("scope", "all");
    return p.toString();
  }, [filters]);

  const fetchTasks = useCallback(
    async (quiet = false) => {
      if (!quiet) setLoading(true);
      setError("");
      try {
        const data = await api<{ tasks: Task[]; meta: ListMeta }>(`/api/tasks?${query}`);
        setTasks(data.tasks);
        setMeta(data.meta);
      } catch (err) {
        if (!quiet) setError(err instanceof ApiError ? err.message : "Failed to load tasks");
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [query],
  );

  useEffect(() => {
    if (user) fetchTasks();
  }, [user, fetchTasks]);

  // Live updates: any server-sent task event triggers a quiet refetch, which
  // also reconciles optimistic state.
  useEffect(() => {
    if (!user) return;
    const token = getToken();
    if (!token) return;
    const es = new EventSource(`${API_URL}/api/events?token=${encodeURIComponent(token)}`);
    es.onmessage = () => setLiveTick((n) => n + 1);
    return () => es.close();
  }, [user]);

  useEffect(() => {
    if (user && liveTick > 0) fetchTasks(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveTick]);

  async function createTask(input: TaskInput) {
    await api("/api/tasks", { method: "POST", body: input });
    setCreating(false);
    toast.push("Task created", "success");
    fetchTasks(true);
  }

  async function updateTask(task: Task, input: TaskInput) {
    await api(`/api/tasks/${task.id}`, { method: "PATCH", body: input });
    setEditing(null);
    toast.push("Task updated", "success");
    fetchTasks(true);
  }

  async function toggleComplete(task: Task) {
    const newStatus: TaskStatus = task.status === "done" ? "todo" : "done";
    const prev = tasks;
    // Optimistic: flip the status immediately, roll back if the server rejects it.
    setTasks((ts) => ts.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t)));
    try {
      await api(`/api/tasks/${task.id}`, { method: "PATCH", body: { status: newStatus } });
    } catch (err) {
      setTasks(prev);
      toast.push(err instanceof ApiError ? err.message : "Could not update the task");
    }
  }

  async function deleteTask(task: Task) {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    const prevTasks = tasks;
    const prevMeta = meta;
    // Optimistic: remove the task immediately, restore it if the delete fails.
    setTasks((ts) => ts.filter((t) => t.id !== task.id));
    setMeta((m) => (m ? { ...m, total: m.total - 1 } : m));
    try {
      await api(`/api/tasks/${task.id}`, { method: "DELETE" });
      fetchTasks(true);
    } catch (err) {
      setTasks(prevTasks);
      setMeta(prevMeta);
      toast.push(err instanceof ApiError ? err.message : "Could not delete the task");
    }
  }

  if (authLoading || !user) return <FullPageSpinner />;

  const isAdmin = user.role === "admin";
  const hasActiveFilters = Boolean(filters.status || filters.search);

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            {filters.scope === "all" ? "All users' tasks" : "My tasks"}
          </h1>
          <button type="button" onClick={() => setCreating(true)} className={primaryButtonClass}>
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New task
          </button>
        </div>

        {/* Filters, search and sort — these all combine. */}
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            placeholder="Search by title…"
            aria-label="Search tasks by title"
            className={inputClass}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <select
            aria-label="Filter by status"
            className={inputClass}
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          >
            <option value="">All statuses</option>
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>

          <select
            aria-label="Filter by priority"
            className={inputClass}
            value={filters.priority}
            onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value, page: 1 }))}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>

          <select
            aria-label="Sort tasks"
            className={inputClass}
            value={`${filters.sortBy}:${filters.order}`}
            onChange={(e) => {
              const [sortBy, order] = e.target.value.split(":");
              setFilters((f) => ({ ...f, sortBy, order, page: 1 }));
            }}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {isAdmin && (
            <select
              aria-label="Task scope"
              className={inputClass}
              value={filters.scope}
              onChange={(e) =>
                setFilters((f) => ({ ...f, scope: e.target.value as Filters["scope"], page: 1 }))
              }
            >
              <option value="mine">My tasks</option>
              <option value="all">All users&apos; tasks</option>
            </select>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-24">
            <Spinner className="h-8 w-8" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => fetchTasks()} />
        ) : tasks.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? "No tasks match your filters" : "No tasks yet"}
            hint={
              hasActiveFilters
                ? "Try changing the search or status filter."
                : "Create your first task to get started."
            }
            action={
              hasActiveFilters ? undefined : (
                <button type="button" onClick={() => setCreating(true)} className={primaryButtonClass}>
                  New task
                </button>
              )
            }
          />
        ) : (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-3">
              {tasks.map((task) => {
                const canEdit = task.userId === user.id;
                return (
                  <TaskCard
                    key={task.id}
                    task={task}
                    canEdit={canEdit}
                    onToggleComplete={() => toggleComplete(task)}
                    onOpen={() => setDetail(task)}
                    onEdit={() => setEditing(task)}
                    onDelete={() => deleteTask(task)}
                  />
                );
              })}
            </ul>
            {meta && <Pagination meta={meta} onPage={(page) => setFilters((f) => ({ ...f, page }))} />}
          </div>
        )}
      </main>

      {creating && <TaskForm onClose={() => setCreating(false)} onSubmit={createTask} />}
      {editing && (
        <TaskForm task={editing} onClose={() => setEditing(null)} onSubmit={(input) => updateTask(editing, input)} />
      )}
      {detail && <TaskDetail task={detail} canEdit={detail.userId === user.id} onClose={() => setDetail(null)} />}
    </>
  );
}
