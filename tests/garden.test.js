import test from 'node:test'
import assert from 'node:assert/strict'
import { gardenEntries, movePeriod, periodStart, splitPlots, plantType, treeModel, TREE_MODELS, shuffledSlots } from '../src/gardenUtils.js'
test('period navigation crosses year and week boundaries', () => {
  assert.equal(periodStart('2027-01-03','weekly'),'2026-12-28')
  assert.equal(movePeriod('2026-12-28','weekly',1),'2027-01-04')
  assert.equal(movePeriod('2026-12-22','monthly',1),'2027-01-01')
  assert.equal(movePeriod('2026-12-22','yearly',-1),'2025-01-01')
})

test('tree models and placement are stable, varied and exclude 88–91', () => {
  const tasks = Array.from({length: 500}, (_, i) => ({id: String(i), completed_at: '2026-12-22T15:00:00Z'}))
  const models = tasks.map(treeModel)
  assert.equal(models[0], treeModel(tasks[0]))
  assert.ok(new Set(models).size > 15)
  assert.ok(models.every(n => n in TREE_MODELS && (n < 88 || n > 91)))
  assert.deepEqual(shuffledSlots(12, '2026-12-22-0'), shuffledSlots(12, '2026-12-22-0'))
  assert.equal(new Set(shuffledSlots(12, '2026-12-22-0')).size, 12)
})

test('plot capacity adjusts without losing completions', () => {
  const entries = Array.from({length: 25}, (_, i) => i)
  assert.deepEqual(splitPlots(entries, 6).map(p => p.length), [6,6,6,6,1])
  assert.deepEqual(splitPlots(entries, 24).map(p => p.length), [24,1])
  assert.deepEqual(splitPlots(entries, 0).map(p => p.length), [12,12,1])
})
test('garden excludes undated tasks and reading chapters', () => {
  const rows = [
    {id:'a',type:'daily',status:'done',completed_at:'2026-12-22T15:00:00Z'},
    {id:'b',type:'subtask',parent_id:'a',status:'done'},
    {id:'r',type:'reading',status:'done'},
    {id:'c',type:'subtask',parent_id:'r',status:'done',completed_at:'2026-12-22T15:00:00Z'}
  ]
  const {dated,undated}=gardenEntries(rows)
  assert.deepEqual(dated.map(t=>t.id),['a'])
  assert.deepEqual(undated.map(t=>t.id),['b'])
  assert.deepEqual(splitPlots(Array.from({length:25})).map(p=>p.length),[12,12,1])
  assert.equal(plantType('a'),plantType('a'))
})
