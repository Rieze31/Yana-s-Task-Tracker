import test from 'node:test'
import assert from 'node:assert/strict'
import { gardenEntries, movePeriod, periodStart, treeModel, TREE_MODELS, shuffledSlots, cellKey, reconcileGardenPositions, gardenTerrain, gardenPeriodLayout, moveGardenTree, TREE_LIGHT_HUES, treeGlowColors } from '../src/gardenUtils.js'

test('tree lighting uses stable, bright colors for every model', () => {
  const colors = new Set()
  for (const model of Object.keys(TREE_MODELS)) {
    assert.ok(model in TREE_LIGHT_HUES)
    const palette = treeGlowColors(model)
    for (const color of Object.values(palette)) assert.match(color, /^#[0-9a-f]{6}$/)
    assert.deepEqual(treeGlowColors(model), palette)
    colors.add(palette.base)
  }
  assert.ok(colors.size > 10)
})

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

test('positions survive period filtering and new completions', () => {
  const entries = Array.from({length: 120}, (_, i) => ({id: String(i)}))
  const initial = reconcileGardenPositions(entries)
  const expanded = reconcileGardenPositions([...entries, {id:'new'}], initial)
  for (const entry of entries) assert.deepEqual(expanded[entry.id], initial[entry.id])
  assert.equal(new Set(Object.values(expanded).map(cellKey)).size, 121)
  assert.deepEqual(reconcileGardenPositions(entries, initial), initial)
  const daily = entries.slice(0, 3).map(t => initial[t.id])
  const yearly = entries.map(t => initial[t.id])
  assert.deepEqual(daily, yearly.slice(0, 3))
})

test('period plots contain every tree in one connected area and retain their arrangement', () => {
  const entries = Array.from({length: 70}, (_, i) => ({id: String(i)}))
  const { positions, tiles } = gardenPeriodLayout(entries)
  assert.equal(Object.keys(positions).length, 70)
  const cells = new Set(tiles.map(cellKey))
  assert.ok(Object.values(positions).every(p => cells.has(cellKey(p))))
  const side = Math.max(...tiles.map(p => Math.max(p.x, p.y))) + 1
  assert.equal(tiles.length, side * side)
  const expanded = gardenPeriodLayout([...entries, {id:'new'}], positions)
  for (const entry of entries) assert.deepEqual(expanded.positions[entry.id], positions[entry.id])
  const free = tiles.find(p => !Object.values(positions).some(q => cellKey(p) === cellKey(q)))
  assert.ok(free)
  const moved = moveGardenTree(positions, entries[0].id, free, tiles)
  assert.ok(moved)
  assert.deepEqual(gardenPeriodLayout(entries, moved).positions, moved)
})

test('custom positions persist and occupied or invalid moves are rejected', () => {
  const entries = [{id:'a'}, {id:'b'}]
  const positions = reconcileGardenPositions(entries, {a:{x:0,y:0}, b:{x:1,y:0}})
  const tiles = gardenTerrain(positions, 3)
  const moved = moveGardenTree(positions, 'a', {x:0,y:1}, tiles)
  assert.deepEqual(moved.a, {x:0,y:1})
  assert.deepEqual(reconcileGardenPositions(entries, moved), moved)
  assert.equal(moveGardenTree(positions, 'a', {x:1,y:0}, tiles), null)
  assert.equal(moveGardenTree(positions, 'a', {x:-1,y:0}, tiles), null)
  assert.ok(tiles.length > gardenTerrain(positions).length)
  const repaired = reconcileGardenPositions(entries, {a:{x:0,y:0}, b:{x:0,y:0}})
  assert.notEqual(cellKey(repaired.a), cellKey(repaired.b))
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
