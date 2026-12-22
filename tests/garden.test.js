import test from 'node:test'
import assert from 'node:assert/strict'
import { gardenEntries, movePeriod, periodStart, treeModel, TREE_MODELS, shuffledSlots, soilLayout, treePositions } from '../src/gardenUtils.js'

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
  assert.deepEqual(shuffledSlots(12, '2026-12-22'), shuffledSlots(12, '2026-12-22'))
  assert.equal(new Set(shuffledSlots(12, '2026-12-22')).size, 12)
})

test('one continuous patch grows with every completion and optional bare soil', () => {
  for (const count of [0, 1, 2, 14, 25, 120]) {
    const entries = Array.from({length: count}, (_, i) => ({id: String(i)}))
    const tiles = soilLayout(count, 3)
    assert.equal(tiles.length, Math.max(1, count) + 3)
    const positions = treePositions(entries, tiles, 'day')
    assert.equal(positions.size, count)
    assert.ok([...positions.keys()].every(i => tiles.some(t => t.index === i)))
    const seen = new Set(['0,0'])
    let previous = 0
    while (previous !== seen.size) {
      previous = seen.size
      for (const {x,y} of tiles) {
        if ([`${x-1},${y}`,`${x+1},${y}`,`${x},${y-1}`,`${x},${y+1}`].some(k => seen.has(k))) seen.add(`${x},${y}`)
      }
    }
    assert.equal(seen.size, tiles.length)
  }
  assert.equal(soilLayout(14).length, 14)
  assert.equal(soilLayout(14, -5).length, 14)
})

test('monthly tree positions remain grouped by local week', () => {
  const entries = [
    {id:'a',localDate:'2026-12-01'}, {id:'b',localDate:'2026-12-02'},
    {id:'c',localDate:'2026-12-09'},
  ]
  const positions = treePositions(entries, soilLayout(entries.length), 'month', true)
  assert.equal(positions.size, 3)
  assert.equal(positions.get(2).id, 'c')
})

test('garden excludes undated tasks and reading chapters', () => {
  const rows = [
    {id:'a',type:'daily',status:'done',completed_at:'2026-12-22T15:00:00Z'},
    {id:'b',type:'subtask',parent_id:'a',status:'done'},
    {id:'r',type:'reading',status:'done'},
    {id:'c',type:'subtask',parent_id:'r',status:'done',completed_at:'2026-12-22T15:00:00Z'},
  ]
  const {dated,undated}=gardenEntries(rows)
  assert.deepEqual(dated.map(t=>t.id),['a'])
  assert.deepEqual(undated.map(t=>t.id),['b'])
})
