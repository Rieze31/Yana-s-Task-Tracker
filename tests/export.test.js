import test from 'node:test'
import assert from 'node:assert/strict'
import ExcelJS from 'exceljs'
import { buildWorkbook } from '../src/exportExcel.js'

test('Excel round trip includes daily sub-tasks and reading chapters', async () => {
  const rows = [
    { id: 'a', type: 'daily', title: 'Plan', status: 'todo' },
    { id: 'b', type: 'subtask', parent_id: 'a', title: 'Prepare', status: 'done' },
    { id: 'r', type: 'reading', title: 'Biology', status: 'todo' },
    { id: 'c', type: 'subtask', parent_id: 'r', title: 'Cells', status: 'done' },
  ]
  const bytes = await buildWorkbook(rows).xlsx.writeBuffer()
  const result = new ExcelJS.Workbook()
  await result.xlsx.load(bytes)
  assert.equal(result.getWorksheet('Daily Subtasks').getCell('B2').value, 'Prepare')
  assert.equal(result.getWorksheet('Readings').getCell('E3').value, 'Cells')
  assert.equal(result.getWorksheet('Readings').getCell('F3').value, 'Completed')
})
