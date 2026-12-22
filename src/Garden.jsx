import { useMemo, useState } from 'react'
import { today, fmtLong, fmtMonth, fmtShort, shiftDate, weekStart } from './lib'
import { gardenEntries, periodStart, movePeriod, treeModel, treePositions, soilLayout, TREE_MODELS } from './gardenUtils'

function readExtraSoil() {
  try {
    return Math.max(0, Math.min(100, Math.floor(Number(localStorage.getItem('yana-garden-extra-soil')) || 0)))
  } catch { return 0 }
}

function GardenPatch({ entries, extra = 0, seed, groupWeeks = false, compact = false }) {
  const tiles = soilLayout(entries.length, extra)
  const trees = treePositions(entries, tiles, seed, groupWeeks)
  const occupied = new Set(tiles.map(t => `${t.x},${t.y}`))
  const point = (x, y) => [(x-y)*25, (x+y)*12.5]
  const corner = (x, y) => point(x-.5, y-.5)
  const poly = points => points.map(p => p.join(',')).join(' ')
  const down = ([x,y]) => [x,y+9]
  const maxX = Math.max(...tiles.map(t => t.x)), maxY = Math.max(...tiles.map(t => t.y))
  const minX = -maxY*25-48, width = (maxX+maxY)*25+96
  const minY = -48, height = (maxX+maxY)*12.5+72
  const svg = <svg viewBox={`${minX} ${minY} ${width} ${height}`} role="img"
    aria-label={`Garden with ${entries.length} ${entries.length === 1 ? 'tree' : 'trees'} and ${tiles.length} ${tiles.length === 1 ? 'soil tile' : 'soil tiles'}`}
    style={compact ? undefined : {
      minWidth: Math.min(2400, Math.max(280, width*.85)),
      maxHeight: Math.min(650, Math.max(260, Math.sqrt(tiles.length)*125)),
    }}
    className={compact ? 'w-full' : 'mx-auto block w-full'}>
    {tiles.map(({x,y,index}) => {
      const [cx,cy] = point(x,y)
      const [back,right,front,left] = [corner(x,y),corner(x+1,y),corner(x+1,y+1),corner(x,y+1)]
      const entry = trees.get(index)
      const model = entry && treeModel(entry)
      return <g key={index}>
        {!occupied.has(`${x+1},${y}`) && <polygon points={poly([right,front,down(front),down(right)])} fill="#765331" stroke="#634426" />}
        {!occupied.has(`${x},${y+1}`) && <polygon points={poly([front,left,down(left),down(front)])} fill="#946940" stroke="#735434" />}
        <polygon points={poly([back,right,front,left])} fill={['#b58a5e','#bc9268','#b98e63'][index%3]} stroke="#987048" strokeWidth=".8" />
        <path d={`M${cx-12} ${cy+1} l3 1 m18 -5 l3 1`} stroke="#89623e" strokeWidth="1.2" strokeLinecap="round" />
        {entry && <g>
          <title>{TREE_MODELS[model]} for {entry.title}</title>
          <ellipse cx={cx} cy={cy+3} rx="11" ry="4" fill="#5f4228" opacity=".3" />
          <image href={`/garden-trees/tree-${model}.webp`} x={cx-23} y={cy-48} width="46" height="51" preserveAspectRatio="xMidYMax meet" />
        </g>}
      </g>
    })}
  </svg>
  return compact ? svg : <div className="overflow-auto" style={{ maxHeight: '70vh' }}>{svg}</div>
}

export default function Garden({ tasks }) {
  const [period, setPeriod] = useState('daily')
  const [anchor, setAnchor] = useState(today)
  const [extra, setExtra] = useState(readExtraSoil)
  const { dated, undated } = useMemo(() => gardenEntries(tasks), [tasks])
  const start = periodStart(anchor, period), end = movePeriod(start, period, 1)
  const entries = dated.filter(t => t.localDate >= start && t.localDate < end)
  const label = period === 'daily' ? fmtLong(start) : period === 'weekly'
    ? `${fmtShort(start)} – ${fmtShort(shiftDate(end,-1))}`
    : period === 'monthly' ? fmtMonth(start.slice(0,7)) : start.slice(0,4)
  const weeks = period === 'monthly' ? [...new Set(entries.map(t => weekStart(t.localDate)))] : []
  const changeExtra = value => {
    const next = Math.max(0, Math.min(100, value))
    setExtra(next)
    try { localStorage.setItem('yana-garden-extra-soil', String(next)) } catch {}
  }
  return <section className="space-y-4" aria-labelledby="garden-title">
    <div>
      <h2 id="garden-title" className="text-2xl font-bold">Garden</h2>
      <p className="text-mute">Each completed task plants a tree in your garden.</p>
    </div>
    <div className="grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-1">
      {['daily','weekly','monthly','yearly'].map(p => <button key={p} aria-pressed={period === p}
        className={`rounded-xl px-1 text-sm font-semibold capitalize ${period === p ? 'bg-raised text-accent' : 'text-mute'}`}
        onClick={() => setPeriod(p)}>{p}</button>)}
    </div>
    <div className="card space-y-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="btn-ghost" aria-label="Previous period" onClick={() => setAnchor(movePeriod(start, period, -1))}>Prev</button>
        <h3 className="min-w-0 flex-1 text-center font-bold">{label}</h3>
        <button className="btn-ghost" aria-label="Next period" onClick={() => setAnchor(movePeriod(start, period, 1))}>Next</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="font-semibold text-accent">{entries.length} {entries.length === 1 ? 'completion' : 'completions'}</p>
        <button className="btn-ghost" onClick={() => setAnchor(today())}>Current period</button>
      </div>
      {period !== 'yearly' && <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-mute">Extra soil tiles</span>
        <button className="btn-ghost" aria-label="Remove extra soil tile" disabled={!extra} onClick={() => changeExtra(extra-1)}>−</button>
        <span aria-live="polite">{extra}</span>
        <button className="btn-ghost" aria-label="Add extra soil tile" disabled={extra >= 100} onClick={() => changeExtra(extra+1)}>+</button>
        <button className="btn-ghost" onClick={() => changeExtra(0)}>Auto size</button>
      </div>}
    </div>
    {period === 'yearly' ? <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({length:12}, (_,i) => {
        const month = start.slice(0,4) + '-' + String(i+1).padStart(2,'0')
        const trees = entries.filter(t => t.localDate.startsWith(month))
        return <button key={month} className="card p-3 text-left" onClick={() => { setAnchor(month+'-01'); setPeriod('monthly') }}>
          <GardenPatch entries={trees} seed={month} compact />
          <span className="block font-bold">{fmtMonth(month)}</span>
          <span className="text-sm text-mute">{trees.length} completed</span>
        </button>
      })}
    </div> : <div className="card space-y-3 p-4 sm:p-5">
      <GardenPatch entries={entries} extra={extra} seed={start} groupWeeks={period === 'monthly'} />
      <p className="text-sm text-mute">
        {entries.length} {entries.length === 1 ? 'tree' : 'trees'} · {Math.max(1, entries.length)+extra} {Math.max(1, entries.length)+extra === 1 ? 'soil tile' : 'soil tiles'}
      </p>
      {!entries.length && <p className="text-mute">Complete a task to plant your first tree.</p>}
      {weeks.length > 0 && <ul className="flex flex-wrap gap-3 text-sm text-mute" aria-label="Trees by week">
        {weeks.map(w => <li key={w}>Week of {fmtShort(w)} · {entries.filter(t => weekStart(t.localDate) === w).length} trees</li>)}
      </ul>}
    </div>}
    {undated.length > 0 && <p className="text-sm text-mute">{undated.length} completed {undated.length === 1 ? 'task has' : 'tasks have'} no completion date and {undated.length === 1 ? 'is' : 'are'} excluded from period views.</p>}
  </section>
}
