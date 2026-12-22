# Local verification

Run `npm test` for date, completion, sync replay, deletion and Excel round-trip
tests. Run `npm run build` for the production PWA build.

For an isolated browser session, set `VITE_DEMO_MODE=1` before
`npm run dev`. The development-only test client uses browser local storage and
never connects to Supabase. Its controls simulate a connection loss and a
server refresh. The local test data is disposable. Production builds cannot
enable the test client.

Check Planner, Calendar, Report, Readings, Focus, Garden and Settings at phone
and desktop widths. Check both appearances, keyboard focus, reduced motion and
larger text. Complete and uncheck a task and a task sub-task, then navigate each
garden period. Test a parent deletion with children and reconnect after local
edits. Browser audio depends on user interaction and browser background-audio
policies.
