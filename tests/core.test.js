import test from 'node:test'
import assert from 'node:assert/strict'
import { iso, shiftDate, shiftMonth, weekStart, isOverdue, calendarDates, isReportTask, isGardenTask, completionPatch } from '../src/lib.js'
import { applyOperation, replay, descendants } from '../src/sync.js'

test('local dates, month boundaries and Monday weeks', () => {
  assert.equal(iso(new Date(2026, 11, 22, 23, 59)), '2026-12-22')
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01')
  assert.equal(shiftMonth('2027-01', -1), '2026-12')
  assert.equal(weekStart('2026-12-27'), '2026-12-21')
})
test('scheduled times and deadlines determine overdue status', () => {
  const now = new Date(2026, 11, 22, 12)
  const t = { status: 'todo', task_date: '2026-12-22', due_time: '09:00' }
  assert.equal(isOverdue(t, now), true)
  assert.equal(isOverdue({ ...t, status: 'done' }, now), false)
  assert.equal(isOverdue({ ...t, due_time: '14:00' }, now), false)
  assert.equal(isOverdue({ ...t, due_time: null }, now), false)
  assert.equal(isOverdue({ ...t, deadline: new Date(2026, 11, 23, 12).toISOString() }, now), true)
})
test('calendar includes scheduled and local deadline dates once', () => {
  const deadline = new Date(2026, 11, 24, 12).toISOString()
  assert.deepEqual(calendarDates({ task_date: '2026-12-22', deadline }), ['2026-12-22', '2026-12-24'])
  assert.deepEqual(calendarDates({ task_date: '2026-12-24', deadline }), ['2026-12-24'])
})
test('reports and garden distinguish reading chapters from task subtasks', () => {
  const rows = [{ id: 'a', type: 'daily' }, { id: 'b', type: 'subtask', parent_id: 'a' },
    { id: 'r', type: 'reading' }, { id: 'c', type: 'subtask', parent_id: 'r' }]
  const map = new Map(rows.map(r => [r.id, r]))
  assert.deepEqual(rows.filter(isReportTask).map(r => r.id), ['a'])
  assert.deepEqual(rows.filter(r => isGardenTask(r, map)).map(r => r.id), ['a', 'b'])
  assert.equal(completionPatch({ status: 'todo' }, { status: 'done' }, new Date('2026-12-22T00:00Z')).completed_at, '2026-12-22T00:00:00.000Z')
  assert.equal(completionPatch({ status: 'done' }, { status: 'todo' }).completed_at, null)
})
test('offline replay and recursive deletion preserve other rows', () => {
  const rows = [{ id: 'a' }, { id: 'b', parent_id: 'a' }, { id: 'c', parent_id: 'b' }]
  assert.deepEqual(descendants(rows, 'a'), ['c', 'b'])
  const ops = [{ action: 'update', id: 'b', row: { status: 'done' } }, { action: 'delete', id: 'c' }]
  assert.deepEqual(replay(rows, ops), [{ id: 'a' }, { id: 'b', parent_id: 'a', status: 'done' }])
  assert.equal(applyOperation(rows, { action: 'insert', id: 'a', row: { id: 'a' } }).length, 3)
})
