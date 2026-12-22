import { useMemo, useState } from 'react'
import { today, fmtLong, fmtMonth, fmtShort, shiftDate, weekStart } from './lib'
import { gardenEntries, periodStart, movePeriod, splitPlots, treeModel, shuffledSlots, TREE_MODELS, PLOT_CAPACITY, PLOT_SIZES } from './gardenUtils'

function readPlotSize() {
  try {
    const size = Number(localStorage.getItem('yana-garden-plot-size'))
    return PLOT_SIZES.includes(size) ? size : PLOT_CAPACITY
  } catch { return PLOT_CAPACITY }
}

function Plot({ entries, seed, label, compact = false }) {
  const count = Math.max(entries.length, entries.length ? 1 : 6)
  const cols = Math.min(6, Math.ceil(Math.sqrt(count * 1.3)))
  const rows = Math.ceil(count / cols)
  const slots = shuffledSlots(cols * rows, seed)
  const point = (x, y) => [(x - y) * 25, (x + y) * 12.5]
  const corner = (x, y) => point(x - .5, y - .5)
  const corners = [corner(0, 0), corner(cols, 0), corner(cols, rows), corner(0, rows)]
  const minX = Math.min(...corners.map(p => p[0])) - 22
  const maxX = Math.max(...corners.map(p => p[0])) + 22
  const minY = Math.min(...corners.map(p => p[1])) - 48
  const maxY = Math.max(...corners.map(p => p[1])) + 20
  const poly = points => points.map(p => p.join(',')).join(' ')
  const down = ([x, y]) => [x, y + 10]
  const [back, right, front, left] = corners
  const plants = new Map(entries.map((entry, i) => [slots[i], entry]))
  const tiles = Array.from({ length: cols * rows }, (_, i) => ({ x: i % cols, y: Math.floor(i / cols), i }))
    .sort((a, b) => a.x + a.y - b.x - b.y || a.y - b.y)
  return <svg viewBox={`${minX} ${minY} ${maxX-minX} ${maxY-minY}`} role="img" aria-label={label}
    className={compact ? 'w-full' : 'mx-auto w-full max-w-md'}>
    <polygon points={poly([left, front, down(front), down(left)])} fill="#926840" stroke="#735434" />
    <polygon points={poly([front, right, down(right), down(front)])} fill="#765331" stroke="#684727" />
    {tiles.map(({ x, y, i }) => {
      const [cx, cy] = point(x, y)
      const entry = plants.get(i)
      const model = entry && treeModel(entry)
      return <g key={i}>
        <polygon points={poly([corner(x,y), corner(x+1,y), corner(x+1,y+1), corner(x,y+1)])}
          fill={['#91c379','#86b96d','#9ac67e'][(x+2*y)%3]} stroke="#77a963" strokeWidth=".65" />
        {entry && <g>
          <title>{TREE_MODELS[model]} for {entry.title}</title>
          <ellipse cx={cx} cy={cy+3} rx="10" ry="3.5" fill="#477746" opacity=".3" />
          <image href={`/garden-trees/tree-${model}.webp`} x={cx-19} y={cy-39} width="38" height="42" preserveAspectRatio="xMidYMax meet" />
        </g>}
      </g>
    })}
  </svg>
}

export default function Garden({ tasks }) {
  const [period, setPeriod] = useState('daily')
  const [anchor, setAnchor] = useState(today)
  const [capacity, setCapacity] = useState(readPlotSize)
  const { dated, undated } = useMemo(() => gardenEntries(tasks), [tasks])
  const start = periodStart(anchor, period), end = movePeriod(start, period, 1)
  const entries = dated.filter(t => t.localDate >= start && t.localDate < end)
  const label = period === 'daily' ? fmtLong(start) : period === 'weekly'
    ? `${fmtShort(start)} – ${fmtShort(shiftDate(end,-1))}, ${start.slice(0,4)}`
    : period === 'monthly' ? fmtMonth(start.slice(0,7)) : start.slice(0,4)
  const groups = period === 'monthly'
    ? [...new Set(entries.map(t => weekStart(t.localDate)))].map(w => ({ key: w, entries: entries.filter(t => weekStart(t.localDate) === w) }))
    : [{ key: start, entries }]
  const changeCapacity = value => {
    const size = Number(value)
    if (!PLOT_SIZES.includes(size)) return
    setCapacity(size)
    try { localStorage.setItem('yana-garden-plot-size', String(size)) } catch {}
  }
  return <section className="space-y-4" aria-labelledby="garden-title">
    <div>
      <h2 id="garden-title" className="text-2xl font-bold">Garden</h2>
      <p className="text-mute">Each completed task grows a randomly selected tree.</p>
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
      <label className="flex flex-wrap items-center gap-2 text-sm text-mute">
        Trees per plot
        <select className="field w-auto" value={capacity} onChange={e => changeCapacity(e.target.value)}>
          {PLOT_SIZES.map(size => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
    </div>
    {period === 'yearly' ? <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({length:12}, (_,i) => {
        const month = start.slice(0,4) + '-' + String(i+1).padStart(2,'0')
        const plants = entries.filter(t => t.localDate.startsWith(month))
        return <button key={month} className="card p-3 text-left" onClick={() => { setAnchor(month+'-01'); setPeriod('monthly') }}>
          <Plot entries={plants.slice(0,capacity)} seed={month} label={`Garden preview for ${fmtMonth(month)}`} compact />
          <span className="block font-bold">{fmtMonth(month)}</span>
          <span className="text-sm text-mute">{plants.length} completed</span>
        </button>
      })}
    </div> : entries.length === 0 ? <div className="card p-8 text-center">
      <Plot entries={[]} seed={start} label="An empty grass plot" />
      <p className="font-semibold">Your garden is ready to grow.</p>
      <p className="text-mute">Complete a task during this period to plant a tree.</p>
    </div> : <div className="grid gap-3 sm:grid-cols-2">
      {groups.flatMap(group => splitPlots(group.entries, capacity).map((plot,i) => <div key={group.key+'-'+i} className="card p-4">
        <h3 className="font-bold">{period === 'monthly' ? `Week of ${fmtShort(group.key)}` : 'Garden plot'} {i+1}</h3>
        <Plot entries={plot} seed={group.key+'-'+i} label={`Plot with ${plot.length} trees`} />
        <p className="text-sm text-mute">{plot.length} {plot.length === 1 ? 'tree' : 'trees'}</p>
      </div>))}
    </div>}
    {undated.length > 0 && <p className="text-sm text-mute">{undated.length} completed {undated.length === 1 ? 'task has' : 'tasks have'} no completion date and {undated.length === 1 ? 'is' : 'are'} excluded from period views.</p>}
  </section>
}
