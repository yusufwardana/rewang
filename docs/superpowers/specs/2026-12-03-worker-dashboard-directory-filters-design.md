# Worker Dashboard and Directory Filters Design

## Intent

Complete the worker dashboard and directory discovery requested for RewangOS. Workers can maintain useful profile information while buyers can find workers by skill and review rating.

## Current state

- Worker dashboard already supports an availability toggle and admin-reviewed profile change requests for daily rate and selected profile fields.
- Directory already supports daily-rate range, availability, rating sort, pagination, and URL-synchronized filters.
- Worker service schedule, a minimum-rating filter, and skill matching in the directory search are missing.

## Goals

- Let workers submit weekly service hours using day-level availability and start/end times in `Asia/Jakarta`.
- Keep schedule and profile edits in the existing admin-review flow; availability remains an immediate, server-validated action.
- Add a minimum rating filter and include worker skills in directory keyword matching.
- Keep filter state shareable through the existing URL query pattern and reset pagination when filters change.
- Display schedule information consistently in the worker dashboard and public profile, without implying a booking or guaranteed availability.

## Non-goals

- Booking, appointment confirmation, or job scheduling between buyer and worker.
- Changes to payment, review eligibility, account roles, or listing approval rules.
- Price filtering across hourly and daily rates; the directory currently displays daily rates only.

## Approaches

1. **Structured weekly schedule (selected):** store seven weekday entries with closed/open state and local start/end times. This supports validation and consistent rendering.
2. **Free-text schedule:** simpler to enter, but difficult to validate, compare, and display consistently.

## Design

- Add a nullable schedule value to worker records with an explicit structured shape, validate it in the worker change-request RPC, and include it in worker and public directory/profile reads.
- Add an editor to the worker profile dashboard. Submitted changes continue to require admin approval. Existing availability remains independently editable through `worker_set_availability`.
- Render saved weekly hours on worker profile details, with a clear empty state when no schedule has been provided. State that hours are information supplied by the worker and not a confirmed booking slot.
- Extend directory filter state with a minimum rating threshold. Workers without reviews do not match a positive rating threshold. Keep it encoded in and restored from the URL.
- Include `Worker.skills` in case-insensitive directory keyword matching. Preserve existing name, category, district, and rate matching.
- Update documentation for the new worker schedule and filter behavior.

## Constraints and open implementation choices

- Reuse the existing React, TypeScript, Supabase RPC, and migration patterns.
- Use the established worker profile-change review flow for schedule edits.
- Keep all displayed schedule times in `Asia/Jakarta` and avoid generating a booking interpretation.
- The builder chooses the exact JSON column shape, validation bounds, and control layout while preserving these behaviors.
