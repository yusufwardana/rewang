# Worker Dashboard and Directory Filters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add worker-managed weekly service hours and complete directory skill and minimum-rating filters.

**Architecture:** Extend the existing worker profile-change request flow with a validated JSON schedule field and expose the approved value through the worker dashboard RPC and public directory view. Keep directory filtering client-side and extend its existing URL-backed state with a rating threshold and skill-aware keyword matching.

**Tech Stack:** React, TypeScript, Supabase PostgreSQL migrations/RPCs, Vite.

**Spec:** `docs/superpowers/specs/2026-12-03-worker-dashboard-directory-filters-design.md`

## Global Constraints

- Worker profile and schedule changes require admin approval; availability remains an immediate server-validated action.
- Weekly schedule times are `Asia/Jakarta` and do not represent confirmed bookings.
- A positive minimum-rating filter excludes workers with no reviews.
- The directory continues to use daily rates for price filtering.
- No tests are added or run under the current task instructions.

## Review Focus

- Malformed schedule JSON or invalid/overnight times must be rejected by the database RPC.
- Profile workers without a saved schedule must continue to load and render without an error.
- Public reads of the security-invoker view must have the needed column grant after migration.
- Rating filters and keyword searches must reset pagination and survive copied URLs.
- A failed schedule submission must preserve the worker's draft and show a retryable error.

---

### Task 1: Worker schedule data, review flow, and presentation

**Files:**
- Create: a migration generated with `supabase migration new worker_service_schedule`
- Modify: `RoleDashboards.tsx`
- Modify: `App.tsx`
- Modify: `supabase/migrations/<generated migration>`
- Modify: `README.md`

**Interfaces:**
- Store `workers.jadwal_layanan` as nullable JSONB: `{ "timezone": "Asia/Jakarta", "days": [{ "day": 1, "closed": true, "start": null, "end": null }, ...] }`; days 1–7 run Monday–Sunday.
- Worker dashboard RPC returns `jadwal_layanan` as the final result column.
- `worker_request_profile_change(bigint,jsonb)` accepts `jadwal_layanan` only when it has seven unique day entries in order, each closed entry has null times, and each open entry has valid `HH:MM` times with `start < end`.
- Admin approval writes the reviewed `jadwal_layanan` value to `workers`; rejection leaves the worker value unchanged.

- [x] Inspect the installed Supabase CLI version and generate the migration using `supabase migration new worker_service_schedule`.
- [x] Add a schedule editor with seven weekday rows, closed/open controls, start and end time inputs, draft preservation, and submission through the existing profile-change RPC.
- [x] Include pending schedule changes in the existing admin change-request diff rendering and approved schedule in the worker dashboard RPC.
- [x] Add the schedule to `workers_directory` and grant the column to `anon` and `authenticated` for the security-invoker view.
- [x] Render weekday hours in the public worker profile with an empty state and clear copy that hours are worker-provided information, not confirmed slots.
- [x] Update README to document the schedule editor and review behavior.
- [x] Review the migration and changed source for SQL shape consistency, RPC grants, and TypeScript field consistency.

### Task 2: Directory skill search and minimum-rating filter

**Files:**
- Modify: `components/DirectoryPage.tsx`
- Modify: `README.md` (same file as Task 1; coordinate without reverting its changes)

**Interfaces:**
- Add `rating` to URL-backed directory filters; accepted values are `3`, `4`, and `4.5`.
- For a threshold `t`, include only workers with `reviewSummaries[id].count > 0` and `reviewSummaries[id].avg >= t`.
- Keyword matching checks name, category, district, rate, and every `Worker.skills` entry case-insensitively.

- [x] Add rating threshold parsing and URL restoration; discard unsupported values safely.
- [x] Add a labeled minimum-rating select with “Semua”, “3+”, “4+”, and “4,5+” choices.
- [x] Include the rating threshold in active-filter count, reset behavior, and URL serialization.
- [x] Extend keyword matching to worker skills while keeping all existing search fields.
- [x] Review combined-filter pagination and no-results behavior against the existing component flow.

### Task 3: Documentation and completion review

**Files:**
- Modify: `README.md`
- Review: all files changed in Tasks 1–2

- [x] Ensure README setup guidance identifies the new migration and lists the added schedule and discovery filters.
- [x] Review `git diff --check` and inspect `git diff` for unintended edits.
- [x] Report completion with the files changed and any integration limitation; do not claim that production Supabase has been migrated or that end-to-end behavior was exercised.

## Self-review

- Spec coverage: structured schedule storage, dashboard editing, admin approval, public schedule display, skill-aware search, minimum rating, URL state, and documentation are assigned above.
- Step granularity: each step names one code, migration, or review outcome.
- Type consistency: all consumers use `jadwal_layanan`; dashboard RPC appends the new field so other returned fields keep their existing positions.
- Review focus: all five listed conditions are assigned to explicit review steps; no tests are added or run under the current instructions.
- Proportion: the plan covers two connected user-facing changes, one schema extension, and their integration points.
