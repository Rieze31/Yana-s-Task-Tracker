import { iso, shiftDate, shiftMonth, weekStart, isGardenTask } from './lib.js'

export const PLOT_CAPACITY = 12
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
export function splitPlots(entries) {
  return Array.from({ length: Math.ceil(entries.length / PLOT_CAPACITY) }, (_, i) =>
    entries.slice(i * PLOT_CAPACITY, (i + 1) * PLOT_CAPACITY))
}
export function plantType(id) {
  let hash = 0
  for (const ch of String(id)) hash = ((hash * 31) + ch.charCodeAt(0)) >>> 0
  return hash % 3
}
