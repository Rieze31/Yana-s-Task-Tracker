import { useMemo, useState } from 'react'
import { today, fmtLong, fmtMonth, fmtShort, shiftDate, weekStart } from './lib'
import { gardenEntries, periodStart, movePeriod, splitPlots, plantType, PLOT_CAPACITY } from './gardenUtils'

function Flower({ type }) {
  return <g strokeLinecap="round" strokeLinejoin="round">
    <path d="M0 0 Q-2 -12 0 -25" stroke="#347343" strokeWidth="2.8" fill="none" />
    <path d="M-1 -5 Q-12 -6 -10 -15 Q-3 -15 -1 -5 M-1 -9 Q8 -9 10 -18 Q2 -18 -1 -9" fill="#539552" stroke="#397744" strokeWidth=".8" />
    {type === 0 && <g transform="translate(0 -25)">
      {[0,60,120,180,240,300].map(a => <ellipse key={a} cx="0" cy="-7" rx="3.6" ry="7" fill="#f6d55a" stroke="#c89a2c" strokeWidth=".7" transform={`rotate(${a})`} />)}
      <circle r="4.7" fill="#ef9b28" stroke="#ba7023" strokeWidth="1" />
      <circle r="2.1" fill="#ffce55" />
    </g>}
    {type === 1 && <g transform="translate(0 -25)">
      {[[-8,1],[-5,-5],[1,-8],[7,-4],[9,2],[4,5],[-3,5],[0,0]].map(([x,y],i) =>
        <g key={i} transform={`translate(${x} ${y})`}>
          {[0,90,180,270].map(a => <ellipse key={a} cy="-2.4" rx="2.5" ry="3" fill={i%2 ? '#ed9fc3' : '#db79a8'} stroke="#b65a89" strokeWidth=".45" transform={`rotate(${a})`} />)}
          <circle r="1.1" fill="#fae4d4" />
        </g>)}
    </g>}
    {type === 2 && <g transform="translate(0 -25)">
      {[0,45,90,135,180,225,270,315].map(a => <ellipse key={a} cy="-7" rx="2.7" ry="6.5" fill="#fffaf0" stroke="#c9cbb0" strokeWidth=".7" transform={`rotate(${a})`} />)}
      <circle r="4" fill="#efbb39" stroke="#bc8d23" strokeWidth=".8" />
    </g>}
  </g>
}

function Plot({ entries, label, compact = false }) {
  const cells = Array.from({length: PLOT_CAPACITY}, (_, i) => ({ x: i % 4, y: Math.floor(i / 4) }))
    .sort((a,b) => a.x+a.y-b.x-b.y || a.y-b.y)
  const tw = 30, th = 15
  const point = (x,y) => [108+(x-y)*tw, 61+(x+y)*th]
  const corner = (x,y) => point(x-.5,y-.5)
  const poly = (points) => points.map(p => p.join(',')).join(' ')
  const [back, right, front, left] = [corner(0,0),corner(4,0),corner(4,3),corner(0,3)]
  const down = ([x,y]) => [x,y+12]
  return <svg viewBox="0 0 230 185" role="img" aria-label={label} className={compact ? 'w-full' : 'mx-auto w-full max-w-sm'}>
    <ellipse cx="113" cy="151" rx="91" ry="19" fill="#183e23" opacity=".12" />
    <polygon points={poly([left,front,down(front),down(left)])} fill="#926840" stroke="#735434" />
    <polygon points={poly([front,right,down(right),down(front)])} fill="#765331" stroke="#684727" />
    <polygon points={poly([back,right,front,left])} fill="#85b96d" stroke="#568b4b" strokeWidth="1.3" />
    {cells.map(({x,y},i) => {
      const [cx,cy] = point(x,y)
      return <g key={`${x}-${y}`}>
        <polygon points={poly([corner(x,y),corner(x+1,y),corner(x+1,y+1),corner(x,y+1)])}
          fill={['#91c379','#86b96d','#9ac67e'][(x+2*y)%3]} stroke="#77a963" strokeWidth=".65" />
        <path d={`M${cx-12} ${cy+3} l-2 -4 m2 4 l2 -5 M${cx+10} ${cy+5} l2 -4`} stroke="#629b55" strokeWidth="1" fill="none" />
        {entries[i] && <g transform={`translate(${cx} ${cy+3})`}><ellipse rx="9" ry="3" fill="#477746" opacity=".3" /><Flower type={plantType(entries[i].id)} /></g>}
      </g>
    })}
  </svg>
}

export default function Garden({ tasks }) {
  const [period, setPeriod] = useState('daily')
  const [anchor, setAnchor] = useState(today)
  const { dated, undated } = useMemo(() => gardenEntries(tasks), [tasks])
  const start = periodStart(anchor, period), end = movePeriod(start, period, 1)
  const entries = dated.filter(t => t.localDate >= start && t.localDate < end)
  const label = period === 'daily' ? fmtLong(start) : period === 'weekly'
    ? `${fmtShort(start)} – ${fmtShort(shiftDate(end,-1))}, ${start.slice(0,4)}`
    : period === 'monthly' ? fmtMonth(start.slice(0,7)) : start.slice(0,4)
  const groups = period === 'monthly'
    ? [...new Set(entries.map(t => weekStart(t.localDate)))].map(w => ({ key: w, entries: entries.filter(t => weekStart(t.localDate) === w) }))
    : [{ key: start, entries }]
  return <section className="space-y-4" aria-labelledby="garden-title">
    <div>
      <h2 id="garden-title" className="text-2xl font-bold">Garden</h2>
      <p className="text-mute">Each completed task grows a flower.</p>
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
    </div>
    {period === 'yearly' ? <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({length:12}, (_,i) => {
        const month = start.slice(0,4) + '-' + String(i+1).padStart(2,'0')
        const plants = entries.filter(t => t.localDate.startsWith(month))
        return <button key={month} className="card p-3 text-left" onClick={() => { setAnchor(month+'-01'); setPeriod('monthly') }}>
          <Plot entries={plants.slice(0,PLOT_CAPACITY)} label={`Garden preview for ${fmtMonth(month)}`} compact />
          <span className="block font-bold">{fmtMonth(month)}</span>
          <span className="text-sm text-mute">{plants.length} completed</span>
        </button>
      })}
    </div> : entries.length === 0 ? <div className="card p-8 text-center">
      <Plot entries={[]} label="An empty grass plot" />
      <p className="font-semibold">Your garden is ready to grow.</p>
      <p className="text-mute">Complete a task during this period to plant a flower.</p>
    </div> : <div className="grid gap-3 sm:grid-cols-2">
      {groups.flatMap(group => splitPlots(group.entries).map((plot,i) => <div key={group.key+'-'+i} className="card p-4">
        <h3 className="font-bold">{period === 'monthly' ? `Week of ${fmtShort(group.key)}` : 'Garden plot'} {i+1}</h3>
        <Plot entries={plot} label={`Plot with ${plot.length} flowers`} />
        <p className="text-sm text-mute">{plot.length} {plot.length === 1 ? 'flower' : 'flowers'}</p>
      </div>))}
    </div>}
    {undated.length > 0 && <p className="text-sm text-mute">{undated.length} completed {undated.length === 1 ? 'task has' : 'tasks have'} no completion date and {undated.length === 1 ? 'is' : 'are'} excluded from period views.</p>}
  </section>
}
