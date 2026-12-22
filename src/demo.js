import { today, shiftDate } from './lib.js'
const KEY = 'yana-demo-server-v1'
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
function seed() {
  const day = today(), yesterday = shiftDate(day,-1), tomorrow = shiftDate(day,1)
  const stamp = new Date().toISOString()
  return [
    {id:'demo-1',type:'daily',title:'Morning reading',status:'todo',task_date:day,due_time:'00:01',priority:'high'},
    {id:'demo-2',type:'daily',title:'Prepare notes',status:'todo',task_date:yesterday,priority:'medium'},
    {id:'demo-3',type:'daily',title:'Review schedule',status:'doing',task_date:day,deadline:new Date(tomorrow+'T14:00').toISOString()},
    {id:'demo-4',type:'subtask',parent_id:'demo-3',title:'Check dates',status:'todo',task_date:day},
    {id:'demo-5',type:'reading',title:'Biology',status:'todo',task_date:day},
    {id:'demo-6',type:'subtask',parent_id:'demo-5',title:'Chapter one',status:'done',task_date:day},
    {id:'demo-7',type:'daily',title:'Finished task',status:'done',task_date:day,completed_at:stamp},
    {id:'demo-8',type:'daily',title:'Older completion',status:'done',task_date:yesterday}
  ].map(t=>({...t,created_at:stamp}))
}
function read() {
  const saved = localStorage.getItem(KEY)
  if (saved) return JSON.parse(saved)
  const rows = seed()
  localStorage.setItem(KEY, JSON.stringify(rows))
  return rows
}
function write(rows) { localStorage.setItem(KEY, JSON.stringify(rows)) }
export function createDemoClient() {
  return {
    from() {
      return {
        select() { return { async order() {
          const snapshot = read()
          await wait(700)
          return { data: snapshot, error: null }
        } } },
        async insert(row) {
          await wait(250)
          const rows = read()
          if (rows.some(t=>t.id===row.id)) return {error:{code:'23505',message:'Duplicate'}}
          write([...rows,row]); return {error:null}
        },
        update(patch) { return { async eq(_,id) {
          await wait(250)
          write(read().map(t=>t.id===id ? {...t,...patch} : t))
          return {error:null}
        } } },
        delete() { return { async eq(_,id) {
          await wait(250)
          write(read().filter(t=>t.id!==id)); return {error:null}
        } } },
      }
    },
    channel() { return { on() { return this }, subscribe() { return this } } },
    removeChannel() {},
  }
}
