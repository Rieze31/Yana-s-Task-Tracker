export const ORDER = ['todo', 'doing', 'done']
export const LABEL = { todo: 'To do', doing: 'Doing', done: 'Done' }
export const COLOR = { todo: '#64748b', doing: '#0284c7', done: '#15803d' }
export const RANK = { high: 0, medium: 1, low: 2 }

// Calendar dates are local dates. Avoid UTC conversion and locale-dependent formatting.
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const today = () => iso(new Date())
const parts = (s) => s.split('-').map(Number)
export const shiftDate = (s, n) => { const [y, m, d] = parts(s); return iso(new Date(y, m - 1, d + n, 12)) }
export const shiftMonth = (s, n) => { const [y, m] = parts(s); return iso(new Date(y, m - 1 + n, 1, 12)).slice(0, 7) }
export const weekStart = (s) => { const [y, m, d] = parts(s); return shiftDate(s, -((new Date(y, m - 1, d, 12).getDay() + 6) % 7)) }
export const fmtLong = (s) => new Date(s + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
export const fmtMonth = (s) => new Date(s + '-01T12:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
export const fmtShort = (s) => new Date(s + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
export const fmtTime = (t) => (t ? `${+t.slice(0, 2) % 12 || 12}:${t.slice(3, 5)} ${+t.slice(0, 2) < 12 ? 'AM' : 'PM'}` : '')
export const countBy = (list) => {
  const c = { todo: 0, doing: 0, done: 0 }
  list.forEach((t) => { if (c[t.status] !== undefined) c[t.status]++ })
  return c
}
export const fmtDeadline = (s) => !s ? '' : new Date(s).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
export const splitDeadline = (s) => {
  const d = new Date(s)
  if (!s || Number.isNaN(d.getTime())) return ['', '']
  return [iso(d), `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`]
}
export const joinDeadline = (date, time) => date ? new Date(`${date}T${time || '23:59'}`).toISOString() : null
export const dueDate = (t) => t.deadline ? splitDeadline(t.deadline)[0] : ''
export const isOverdue = (t, now = new Date()) => {
  if (t.status === 'done') return false
  if (t.deadline && new Date(t.deadline).getTime() < now.getTime()) return true
  if (!t.task_date) return false
  if (t.due_time) return new Date(`${t.task_date}T${t.due_time.slice(0, 5)}`).getTime() < now.getTime()
  if (t.deadline) return false
  return t.task_date < iso(now)
}
export const calendarDates = (t) => [...new Set([t.task_date, dueDate(t)].filter(Boolean))]
export const isReportTask = (t) => !t.parent_id && ['daily', 'monthly', 'project'].includes(t.type)
export const isGardenTask = (t, byId) => {
  if (t.type !== 'subtask') return ['daily', 'monthly', 'project'].includes(t.type) && !t.parent_id
  const seen = new Set([t.id])
  let parent = byId.get(t.parent_id)
  while (parent && !seen.has(parent.id)) {
    if (parent.type === 'reading') return false
    if (!parent.parent_id) return isReportTask(parent)
    seen.add(parent.id)
    parent = byId.get(parent.parent_id)
  }
  return false
}
export const completionPatch = (existing, patch, now = new Date()) => {
  if (!patch.status || patch.status === existing.status) return patch
  return { ...patch, completed_at: patch.status === 'done' ? now.toISOString() : null }
}
// Compatibility with older rows that stored priority, type and parent in notes.
export function packMetadata(row) {
  const meta = {}
  if (row.priority && row.priority !== 'medium') meta.pri = row.priority
  if (row.type && !['daily', 'monthly'].includes(row.type)) meta.type = row.type
  if (row.parent_id) meta.pid = row.parent_id
  const notes = (row.notes || '').replace(/\[\[YANA:(.*?)\]\]\n?/g, '').trim()
  if (!Object.keys(meta).length) return notes || null
  const tag = `[[YANA:${JSON.stringify(meta)}]]`
  return notes ? `${tag}\n${notes}` : tag
}
export function unpackMetadata(row) {
  let notes = row.notes || '', priority = row.priority || 'medium', type = row.type || 'daily', parent_id = row.parent_id || null
  const match = notes.match(/\[\[YANA:(.*?)\]\]\n?/)
  if (match) {
    try {
      const meta = JSON.parse(match[1])
      if (meta.pri) priority = meta.pri
      if (meta.type) type = meta.type
      if (meta.pid) parent_id = meta.pid
      notes = notes.replace(match[0], '').trim()
    } catch {}
  }
  return { ...row, notes: notes || null, priority, type, parent_id, ...(match ? { _legacyMetadata: true } : {}) }
}
let ctx
export function unlockAudio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  } catch {}
}
export function scheduleDing(delay = 0) {
  try {
    unlockAudio()
    if (!ctx) return () => {}
    const t = ctx.currentTime + delay
    const nodes = []
    ;[880, 1318.5].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * 0.12
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, s)
      g.gain.exponentialRampToValueAtTime(0.25, s + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.6)
      o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + 0.65)
      nodes.push(o)
      o.onended = () => { o.disconnect(); g.disconnect() }
    })
    return () => {
      if (ctx.currentTime < t - 0.05) nodes.forEach((o) => { try { o.stop() } catch {} })
    }
  } catch { return () => {} }
}
export function ding() { scheduleDing() }
