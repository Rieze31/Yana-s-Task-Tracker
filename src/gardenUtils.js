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
// Dominant canopy hues sampled from the supplied transparent tree artwork.
export const TREE_LIGHT_HUES = {
  1:85, 5:95, 6:85, 9:65, 13:95, 20:55, 21:75, 24:345,
  27:25, 28:135, 34:85, 35:205, 37:205, 40:195, 41:85,
  42:15, 43:45, 44:275, 85:205, 106:25, 107:215, 108:185,
}
function hslHex(h, s, l) {
  const a = s * Math.min(l, 1-l)
  const channel = n => {
    const k = (n + h/30) % 12
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k-3, 9-k, 1))))
      .toString(16).padStart(2, '0')
  }
  return '#' + channel(0) + channel(8) + channel(4)
}
export function treeGlowColors(model) {
  const hue = TREE_LIGHT_HUES[model] ?? 85
  return { base: hslHex(hue, .95, .66), highlight: hslHex(hue, .9, .86), tint: hslHex(hue, .9, .57) }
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
export const cellKey = ({ x, y }) => `${x},${y}`
const validCell = p => p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
  p.x >= 0 && p.y >= 0 && p.x < 256 && p.y < 256

// Positions belong to tasks, independently of the selected date range.
export function reconcileGardenPositions(entries, saved = {}) {
  const positions = {}, occupied = new Set()
  for (const entry of entries) {
    const p = saved[entry.id]
    if (validCell(p) && !occupied.has(cellKey(p))) {
      positions[entry.id] = { x: p.x, y: p.y }
      occupied.add(cellKey(p))
    }
  }
  let side = Math.max(2, ...Object.values(positions).map(p => Math.max(p.x, p.y) + 1))
  for (const entry of entries) {
    if (positions[entry.id]) continue
    let free = []
    while (!free.length) {
      for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
        if (!occupied.has(cellKey({ x, y }))) free.push({ x, y })
      }
      if (!free.length) side++
    }
    const p = free[gardenHash(entry.id + ':' + (entry.completed_at || '')) % free.length]
    positions[entry.id] = p
    occupied.add(cellKey(p))
  }
  return positions
}
export function gardenTerrain(positions, extra = 0) {
  const points = Object.values(positions)
  const side = Math.max(3, Math.ceil(Math.sqrt(points.length)), ...points.map(p => Math.max(p.x, p.y) + 1))
  const count = side * side + Math.max(0, Math.min(100, Math.floor(Number(extra) || 0)))
  return Array.from({ length: count }, (_, i) => ({ x: i % side, y: Math.floor(i / side) }))
    .sort((a, b) => a.x + a.y - b.x - b.y || a.y - b.y)
}
// Each period has one compact, connected plot. Saved positions keep trees
// stable when returning to that period or when new completions arrive.
export function gardenPeriodLayout(entries, saved = {}, extra = 0) {
  const positions = reconcileGardenPositions(entries, saved)
  return { positions, tiles: gardenTerrain(positions, extra) }
}
export function moveGardenTree(positions, id, target, tiles) {
  if (!positions[id] || !validCell(target)) return null
  const key = cellKey(target)
  if (!tiles.some(t => cellKey(t) === key)) return null
  if (Object.entries(positions).some(([other, p]) => other !== id && cellKey(p) === key)) return null
  return { ...positions, [id]: { x: target.x, y: target.y } }
}
