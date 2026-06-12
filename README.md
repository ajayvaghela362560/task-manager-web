# TaskFlow Web

Frontend for TaskFlow, a task management application. Built with **Next.js 16
(App Router, TypeScript) and Tailwind CSS v4**.

Companion backend (NestJS + PostgreSQL):
[task-manager-api](https://github.com/ajayvaghela362560/task-manager-api) —
deploy it separately and point `NEXT_PUBLIC_API_URL` at it.

## Live demo

**App:** https://task-manager-web-007.vercel.app

The backing API runs on Render's free tier and sleeps when idle — the first request
after a quiet period (e.g. the first login) can take ~30s.

## Features

- Task list with **status filter, debounced title search, six sort modes and
  pagination — all combinable**
- Create/edit modal with client-side validation (server field errors surface inline)
- Mark complete and delete straight from the list — **optimistic UI with
  rollback on failure**
- Task detail view with **file attachments** (upload/download/remove) and a
  per-task **activity log**
- **Live updates** via Server-Sent Events — changes appear in every open session
- Signup/login with persisted session (a refresh keeps you logged in)
- Admin scope switch to view all users' tasks (read-only) when logged in as admin
- Loading, empty and error states; responsive mobile/desktop layout
- **Dark mode** toggle persisted in localStorage, applied before hydration

## Running locally

Requires Node 22+ and a running TaskFlow API.

```bash
npm install
NEXT_PUBLIC_API_URL=http://localhost:8080 npm run dev
```

Open http://localhost:3000. The only environment variable is documented in
[.env.example](.env.example) — copy it to `.env.local` if you prefer a file.

## Tests

```bash
npm test        # vitest — form validation suite
npm run lint
npm run build
```

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, tests
and the production build on every push.

## Deploying to Vercel

1. Push this repository to GitHub.
2. In Vercel: **Add New → Project**, import the repo — Next.js is detected
   automatically, no configuration file needed.
3. Add one environment variable: `NEXT_PUBLIC_API_URL` = your API URL
   (e.g. `https://taskflow-api.onrender.com`) — **no trailing slash**.
4. Deploy, then set the API's `CORS_ORIGIN` to your new Vercel URL.

Because `NEXT_PUBLIC_*` variables are inlined at build time, redeploy after
changing it.

A [Dockerfile](Dockerfile) (standalone output) is also included if you prefer
deploying to any container host instead.

## Notes and trade-offs

- **JWT in localStorage** — simple persisted sessions; an httpOnly cookie
  would be more XSS-resilient but requires same-site API hosting.
- **Live updates refetch the list** rather than patching a client cache — a
  quiet refetch after each SSE event keeps filters/sort/pagination consistent
  with the server with far less complexity.
- **Due dates render in UTC** to match the API's midnight-UTC storage, so the
  displayed date never drifts across timezones.
