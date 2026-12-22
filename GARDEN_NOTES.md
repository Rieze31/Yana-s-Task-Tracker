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

## Garden workspace

Convert instants to the device's local calendar date. Weeks start Monday and
end Sunday. Daily, weekly, monthly and yearly views use the same completed
tasks. Weekly, monthly and yearly each show one compact, connected plot for
the selected period. Each period has its own saved arrangement, so returning
to it preserves tree positions. Daily positions remain unchanged. The year
view includes month navigation. Week totals appear in the monthly view.

Choose a model from the ordered `TREE_MODELS` list in `src/gardenUtils.js`
using `gardenHash(id + ":" + completed_at)` modulo model count. Models 88–91
from the supplied reference are excluded. The automatic position algorithm
reserves saved cells first and selects free cells using the same task hash.
Users can drag trees or use the grid controls in Arrange trees mode. Positions
and extra grass are saved in device local storage. They are not shared through
Supabase. Reset positions restores the automatic arrangement.

Tree lighting follows the transparent outline of each tree with a narrow,
static glow. Each model uses a bright hue sampled from its canopy artwork.
The rim, canopy tint and localized highlights share that hue. Users can choose
bright, soft or off. Lighting preferences are saved on the device.

## Synchronization

Persist completion changes with status, queue offline writes in order and
preserve pending edits during refresh. Before the column exists, the web client
saves status alone and keeps newly captured dates locally. Once the column is
available, it attempts to sync those captured dates for rows still marked done.
Other devices cannot recover these dates before sync. Apply the migration
before relying on shared garden history.
