# Garden integration notes

## Shared data

The approved migration adds nullable `public.tasks.completed_at timestamptz`.
Do not backfill existing rows or change RLS, policies, authentication,
publications, or other columns. Check the live schema before relying on sync.

When a task or task sub-task transitions to done, set `completed_at` to the
current instant in UTC ISO 8601. Clear it when unchecked. Repeatedly setting
done preserves the original timestamp. A new task created as done gets the
current instant. Never infer completion time from a scheduled date or deadline.

Count root daily, monthly and project tasks and their task sub-tasks. Exclude
reading subjects and chapters. Follow parent IDs to distinguish them. Only
done rows with a valid completion timestamp produce a tree. Count undated done
rows separately and exclude them from period views.

## Periods and soil

Convert instants to the device's local calendar date. Weeks start Monday and
end Sunday. Monthly views group trees by Monday-starting week within one patch.
Yearly shows twelve monthly previews, each opening its month. Previous, next
and current period use local calendar arithmetic.

Daily, weekly and monthly views each show one connected patch. Its soil tile
count grows with the number of completed tasks. A user can add up to 100
extra bare tiles or return to automatic sizing. This preference is local to
the device. An empty garden starts with one soil tile.

Choose a tree from the ordered `TREE_MODELS` list in `src/gardenUtils.js`
using `gardenHash(id + ":" + completed_at)` modulo model count. The hash and
shuffle algorithms in that file define shared visual behavior. Models 88–91
from the supplied reference are excluded. Each completion adds one tree.
Re-completing a task records a new instant and may select a new model.

## Synchronization

Persist completion changes with status, queue offline writes in order and
preserve pending edits during refresh. Before the column exists, the web client
saves status alone and keeps newly captured dates locally. Once the column is
available, it attempts to sync those captured dates for rows still marked done.
Other devices cannot recover these dates before sync. Apply the migration
before relying on shared garden history.
