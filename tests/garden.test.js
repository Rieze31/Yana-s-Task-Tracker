import test from 'node:test'
import assert from 'node:assert/strict'
import { gardenEntries, movePeriod, periodStart, splitPlots, plantType } from '../src/gardenUtils.js'
test('period navigation crosses year and week boundaries', () => {
  assert.equal(periodStart('2027-01-03','weekly'),'2026-12-28')
  assert.equal(movePeriod('2026-12-28','weekly',1),'2027-01-04')
  assert.equal(movePeriod('2026-12-22','monthly',1),'2027-01-01')
  assert.equal(movePeriod('2026-12-22','yearly',-1),'2025-01-01')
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
