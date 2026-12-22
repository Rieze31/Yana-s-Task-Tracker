import { iso, shiftDate, shiftMonth, weekStart, isGardenTask } from './lib.js'

// Models selected from the supplied reference. Models 88–91 are excluded.
export const TREE_MODELS = {
  1: 'Cedar', 5: 'Lemon Tree', 6: 'Triplets', 9: 'Cherry Blossom',
  13: 'Chinese Pine', 20: 'Ginkgo', 21: 'Wisteria', 24: 'Candy Tree',
  27: 'Maple', 28: 'Baobab', 34: 'Apple Tree',
  35: 'Starry Tree', 37: 'Moon Tree', 40: 'Blue Oak Tree', 41: 'Oak Tree',
  42: 'Pink Oak Tree', 43: 'Yellow Oak Tree', 44: 'Purple Oak Tree',
  85: 'Wishing Tree', 106: 'Mooncake Tree', 107: 'Cloud Moon Tree', 108: 'Spooky Tree',
}
export function gardenHash(value) {
  let hash = 2166136261
  for (const ch of String(value)) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619)
  hash ^= hash >>> 16
  hash = Math.imul(hash, 0x7feb352d)
  return (hash ^ (hash >>> 15)) >>> 0
}
export function treeModel(task) {
  const models = Object.keys(TREE_MODELS).map(Number)
  return models[gardenHash(task.id + ':' + (task.completed_at || '')) % models.length]
}
export function shuffledSlots(count, seed) {
  const slots = Array.from({ length: count }, (_, i) => i)
  let state = gardenHash(seed)
  for (let i = count - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const j = state % (i + 1)
    ;[slots[i], slots[j]] = [slots[j], slots[i]]
  }
  return slots
}
export function periodStart(date, period) {
  if (period === 'weekly') return weekStart(date)
  if (period === 'monthly') return date.slice(0, 7) + '-01'
  if (period === 'yearly') return date.slice(0, 4) + '-01-01'
  return date
}
export function movePeriod(date, period, amount) {
  const start = periodStart(date, period)
  if (period === 'daily') return shiftDate(start, amount)
  if (period === 'weekly') return shiftDate(start, amount * 7)
  return shiftMonth(start, amount * (period === 'yearly' ? 12 : 1)) + '-01'
}
export function gardenEntries(tasks) {
  const byId = new Map(tasks.map(t => [t.id, t]))
  const done = tasks.filter(t => t.status === 'done' && isGardenTask(t, byId))
  const dated = [], undated = []
  for (const task of done) {
    const stamp = task.completed_at && new Date(task.completed_at)
    if (!stamp || Number.isNaN(stamp.getTime())) undated.push(task)
    else dated.push({ ...task, localDate: iso(stamp) })
  }
  dated.sort((a, b) => a.completed_at.localeCompare(b.completed_at) || a.id.localeCompare(b.id))
  return { dated, undated }
}
// One connected patch with exactly one tile per tree, plus optional bare soil.
export function soilLayout(treeCount, extra = 0) {
  const bare = Math.max(0, Math.min(100, Math.floor(Number(extra) || 0)))
  const count = Math.max(1, treeCount) + bare
  const cols = Math.ceil(Math.sqrt(count * 1.25))
  return Array.from({ length: count }, (_, i) => ({
    x: i % cols, y: Math.floor(i / cols), index: i,
  })).sort((a, b) => a.x + a.y - b.x - b.y || a.y - b.y)
}
export function treePositions(entries, tiles, seed, groupWeeks = false) {
  if (!groupWeeks) {
    const slots = shuffledSlots(tiles.length, seed)
    return new Map(entries.map((entry, i) => [tiles[slots[i]].index, entry]))
  }
  const positions = new Map()
  const weeks = new Map()
  for (const entry of entries) {
    const week = weekStart(entry.localDate)
    if (!weeks.has(week)) weeks.set(week, [])
    weeks.get(week).push(entry)
  }
  let offset = 0
  for (const [week, group] of weeks) {
    const slots = shuffledSlots(group.length, seed + week)
    group.forEach((entry, i) => positions.set(tiles[offset + slots[i]].index, entry))
    offset += group.length
  }
  return positions
}
