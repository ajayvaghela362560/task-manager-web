export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 5000;
export const PASSWORD_MIN = 8;

export interface TaskFormValues {
  title: string;
  description: string;
  status: string;
  priority: string;
  /** yyyy-mm-dd from <input type="date">, or "" for no due date */
  dueDate: string;
}

export type FieldErrors<T> = Partial<Record<keyof T & string, string>>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateTaskForm(values: TaskFormValues): FieldErrors<TaskFormValues> {
  const errors: FieldErrors<TaskFormValues> = {};
  const title = values.title.trim();
  if (!title) {
    errors.title = "Title is required";
  } else if (title.length > TITLE_MAX) {
    errors.title = `Title must be at most ${TITLE_MAX} characters`;
  }
  if (values.description.length > DESCRIPTION_MAX) {
    errors.description = `Description must be at most ${DESCRIPTION_MAX} characters`;
  }
  if (values.dueDate && (!DATE_RE.test(values.dueDate) || Number.isNaN(Date.parse(values.dueDate)))) {
    errors.dueDate = "Enter a valid date";
  }
  return errors;
}

export interface SignupFormValues {
  name: string;
  email: string;
  password: string;
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function validateSignupForm(values: SignupFormValues): FieldErrors<SignupFormValues> {
  const errors: FieldErrors<SignupFormValues> = {};
  if (!values.name.trim()) {
    errors.name = "Name is required";
  }
  if (!EMAIL_RE.test(values.email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (values.password.length < PASSWORD_MIN) {
    errors.password = `Password must be at least ${PASSWORD_MIN} characters`;
  }
  return errors;
}

export interface LoginFormValues {
  email: string;
  password: string;
}

export function validateLoginForm(values: LoginFormValues): FieldErrors<LoginFormValues> {
  const errors: FieldErrors<LoginFormValues> = {};
  if (!EMAIL_RE.test(values.email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (!values.password) {
    errors.password = "Password is required";
  }
  return errors;
}
