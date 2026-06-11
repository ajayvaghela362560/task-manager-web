"use client";

import { useState, type FormEvent } from "react";

import { FormError, FormField, inputClass, primaryButtonClass, secondaryButtonClass } from "@/components/form-field";
import { Modal } from "@/components/modal";
import { Spinner } from "@/components/states";
import { ApiError } from "@/lib/api";
import { toDateInputValue } from "@/lib/format";
import type { Task, TaskInput } from "@/lib/types";
import { validateTaskForm, type FieldErrors, type TaskFormValues } from "@/lib/validation";

export function TaskForm({
  task,
  onClose,
  onSubmit,
}: {
  /** when set, the form edits this task; otherwise it creates a new one */
  task?: Task | null;
  onClose: () => void;
  onSubmit: (input: TaskInput) => Promise<void>;
}) {
  const [values, setValues] = useState<TaskFormValues>({
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "todo",
    priority: task?.priority ?? "medium",
    dueDate: task?.dueDate ? toDateInputValue(task.dueDate) : "",
  });
  const [errors, setErrors] = useState<FieldErrors<TaskFormValues>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function set<K extends keyof TaskFormValues>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validateTaskForm(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    setFormError("");
    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description,
        status: values.status,
        priority: values.priority,
        // Due dates are stored as midnight UTC; "" clears the date on PATCH.
        dueDate: values.dueDate ? `${values.dueDate}T00:00:00Z` : "",
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setErrors(err.fields as FieldErrors<TaskFormValues>);
        setFormError(err.message);
      } else {
        setFormError("Something went wrong");
      }
      setSubmitting(false);
    }
  }

  return (
    <Modal title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <FormError message={formError} />

        <FormField label="Title" htmlFor="task-title" error={errors.title}>
          <input
            id="task-title"
            type="text"
            className={inputClass}
            placeholder="What needs to be done?"
            value={values.title}
            onChange={(e) => set("title", e.target.value)}
            autoFocus
          />
        </FormField>

        <FormField label="Description" htmlFor="task-description" error={errors.description}>
          <textarea
            id="task-description"
            rows={3}
            className={inputClass}
            placeholder="Optional details"
            value={values.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="Status" htmlFor="task-status" error={errors.status}>
            <select
              id="task-status"
              className={inputClass}
              value={values.status}
              onChange={(e) => set("status", e.target.value)}
            >
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </FormField>

          <FormField label="Priority" htmlFor="task-priority" error={errors.priority}>
            <select
              id="task-priority"
              className={inputClass}
              value={values.priority}
              onChange={(e) => set("priority", e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </FormField>

          <FormField label="Due date" htmlFor="task-due" error={errors.dueDate}>
            <input
              id="task-due"
              type="date"
              className={inputClass}
              value={values.dueDate}
              onChange={(e) => set("dueDate", e.target.value)}
            />
          </FormField>
        </div>

        <div className="mt-2 flex justify-end gap-3">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Cancel
          </button>
          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting && <Spinner className="h-4 w-4 text-white" />}
            {task ? "Save changes" : "Create task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
