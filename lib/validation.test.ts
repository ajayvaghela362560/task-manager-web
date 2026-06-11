import { describe, expect, it } from "vitest";

import {
  TITLE_MAX,
  validateLoginForm,
  validateSignupForm,
  validateTaskForm,
} from "./validation";

describe("validateTaskForm", () => {
  const valid = {
    title: "Write report",
    description: "Quarterly numbers",
    status: "todo",
    priority: "high",
    dueDate: "2026-06-20",
  };

  it("accepts a fully valid form", () => {
    expect(validateTaskForm(valid)).toEqual({});
  });

  it("accepts an empty due date", () => {
    expect(validateTaskForm({ ...valid, dueDate: "" })).toEqual({});
  });

  it("requires a non-blank title", () => {
    expect(validateTaskForm({ ...valid, title: "" })).toHaveProperty("title");
    expect(validateTaskForm({ ...valid, title: "   " })).toHaveProperty("title");
  });

  it("rejects an overlong title", () => {
    expect(validateTaskForm({ ...valid, title: "x".repeat(TITLE_MAX + 1) })).toHaveProperty("title");
  });

  it("rejects a malformed due date", () => {
    expect(validateTaskForm({ ...valid, dueDate: "not-a-date" })).toHaveProperty("dueDate");
    expect(validateTaskForm({ ...valid, dueDate: "2026-13-45" })).toHaveProperty("dueDate");
  });
});

describe("validateSignupForm", () => {
  const valid = { name: "Ada", email: "ada@example.com", password: "password123" };

  it("accepts a valid signup", () => {
    expect(validateSignupForm(valid)).toEqual({});
  });

  it("requires name, valid email and a long-enough password", () => {
    expect(validateSignupForm({ ...valid, name: " " })).toHaveProperty("name");
    expect(validateSignupForm({ ...valid, email: "nope" })).toHaveProperty("email");
    expect(validateSignupForm({ ...valid, password: "short" })).toHaveProperty("password");
  });
});

describe("validateLoginForm", () => {
  it("accepts a valid login", () => {
    expect(validateLoginForm({ email: "ada@example.com", password: "x" })).toEqual({});
  });

  it("requires a valid email and a password", () => {
    expect(validateLoginForm({ email: "nope", password: "x" })).toHaveProperty("email");
    expect(validateLoginForm({ email: "ada@example.com", password: "" })).toHaveProperty("password");
  });
});
