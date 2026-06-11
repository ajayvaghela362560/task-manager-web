"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { FormError, FormField, inputClass, primaryButtonClass } from "@/components/form-field";
import { Spinner } from "@/components/states";
import { ThemeToggle } from "@/components/theme-toggle";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { validateSignupForm, type FieldErrors, type SignupFormValues } from "@/lib/validation";

export default function SignupPage() {
  const { user, loading, signup } = useAuth();
  const router = useRouter();

  const [values, setValues] = useState<SignupFormValues>({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors<SignupFormValues>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/tasks");
  }, [loading, user, router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validateSignupForm(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    setFormError("");
    try {
      await signup(values.name.trim(), values.email.trim(), values.password);
      router.replace("/tasks");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setErrors(err.fields as FieldErrors<SignupFormValues>);
        setFormError(err.message);
      } else {
        setFormError("Something went wrong");
      }
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Start organizing your tasks with TaskFlow
        </p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
          <FormError message={formError} />
          <FormField label="Name" htmlFor="name" error={errors.name}>
            <input
              id="name"
              type="text"
              autoComplete="name"
              className={inputClass}
              value={values.name}
              onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
            />
          </FormField>
          <FormField label="Email" htmlFor="email" error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className={inputClass}
              value={values.email}
              onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
            />
          </FormField>
          <FormField label="Password" htmlFor="password" error={errors.password}>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              className={inputClass}
              value={values.password}
              onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
            />
          </FormField>
          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting && <Spinner className="h-4 w-4 text-white" />}
            Sign up
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
