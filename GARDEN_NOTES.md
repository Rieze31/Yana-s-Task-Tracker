# Garden integration notes

## Shared data contract

Add `public.tasks.completed_at timestamptz NULL` using
`migrations/001_completed_at.sql` only after the owner approves the live migration.
The migration has not been run by this work. Do not backfill existing rows or
change RLS, policies, authentication, publications, or other columns.

When a task or task sub-task transitions from any other status to `done`, set
`completed_at` to the current instant (UTC ISO 8601 on the wire). When it
transitions away from `done`, set `completed_at` to NULL in the same update.
Repeatedly setting `done` preserves the original timestamp. A new task created
as done gets the current instant. Never infer a completion time from the
scheduled date, deadline, or creation time.

Count root daily, monthly and project tasks and their task sub-tasks. Exclude
reading subjects and their chapters, including sub-tasks below a reading
subject. Follow parent IDs to distinguish task sub-tasks from chapters. Only
currently done rows with a valid completion timestamp produce a plant. Unchecking
removes the plant. Count done rows without a timestamp separately and explain
that they are excluded from period views.

## Periods and plots

Convert each stored instant to the device's local calendar date. Daily uses that
date. Weekly starts Monday and ends Sunday. Monthly uses the local calendar
month and groups plants by Monday-starting week, restricted to that month.
Yearly has twelve monthly previews; selecting one opens its month. Previous,
next and current period controls use local calendar arithmetic, including year
and daylight-saving boundaries.

Daily and weekly views split plants into additional plots after 12 plants.
Monthly splits each week into plots of 12. Yearly previews display up to 12
plants and the full month count. Sort by completion instant and ID for stable
placement. Choose daffodil, pink hydrangea or white cosmos by an unsigned
32-bit rolling hash of the ID, multiplying by 31 and adding each character code,
then taking modulo 3. This keeps a task's flower consistent across views.

## Synchronization

Persist completion changes with the task status, queue offline writes in order,
and preserve pending edits during refresh. The web client tolerates the missing
column before migration by saving status alone and warning that the completion
date cannot sync. Completion dates recorded before the column exists cannot
be recovered on other devices. Apply the migration before relying on shared
garden history.
