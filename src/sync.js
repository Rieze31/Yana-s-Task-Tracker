export const CACHE_KEY = 'yana-tasks-cache'
export const QUEUE_KEY = 'yana-sync-queue'

export function applyOperation(rows, op) {
  if (op.action === 'insert') return [...rows.filter((r) => r.id !== op.id), op.row]
  if (op.action === 'delete') return rows.filter((r) => r.id !== op.id)
  return rows.map((r) => r.id === op.id ? { ...r, ...op.row } : r)
}
export function replay(rows, operations) {
  return operations.reduce(applyOperation, rows)
}
export function descendants(rows, id) {
  const found = new Set([id]), result = []
  const visit = (parent) => {
    for (const row of rows) {
      if (row.parent_id !== parent || found.has(row.id)) continue
      found.add(row.id); visit(row.id); result.push(row.id)
    }
  }
  visit(id)
  return result
}
export function isPending(operations, id) {
  return operations.some((op) => op.id === id)
}
