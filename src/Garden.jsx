import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { today, fmtLong, fmtMonth, fmtShort, shiftDate, weekStart } from './lib'
import {
  gardenEntries, periodStart, movePeriod, treeModel, TREE_MODELS, cellKey,
  reconcileGardenPositions, gardenTerrain, gardenPeriodLayout, moveGardenTree, treeGlowColors,
} from './gardenUtils'

const POSITION_KEY = 'yana-garden-tree-positions'
const PERIOD_POSITION_KEY = 'yana-garden-period-positions'
const EXTRA_KEY = 'yana-garden-extra-soil'
const LIGHT_KEY = 'yana-garden-lighting'
function readSaved(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}

const HALF_X = 56, HALF_Y = 28
const point = (x, y) => [(x-y)*HALF_X, (x+y)*HALF_Y]
const corner = (x, y) => point(x-.5, y-.5)
const polygon = points => points.map(p => p.join(',')).join(' ')
const down = ([x,y]) => [x,y+12]
const DIRECTIONS = {
  ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1],
}

function TreeLightDefinitions({ prefix, model }) {
  const { base, highlight, tint } = treeGlowColors(model)
  const id = `${prefix}-light-${model}`
  return <g>
    <radialGradient id={`${id}-sun`} cx="36%" cy="28%" r="58%">
      <stop offset="0%" stopColor={highlight} />
      <stop offset="12%" stopColor={highlight} stopOpacity=".85" />
      <stop offset="48%" stopColor={base} stopOpacity=".45" />
      <stop offset="100%" stopColor={base} stopOpacity="0" />
    </radialGradient>
    <radialGradient id={`${id}-secondary`} cx="72%" cy="43%" r="37%">
      <stop offset="0%" stopColor={highlight} stopOpacity=".9" />
      <stop offset="35%" stopColor={base} stopOpacity=".6" />
      <stop offset="100%" stopColor={base} stopOpacity="0" />
    </radialGradient>
    <radialGradient id={`${id}-tint`} cx="48%" cy="32%" r="52%">
      <stop offset="0%" stopColor={tint} />
      <stop offset="65%" stopColor={tint} stopOpacity=".85" />
      <stop offset="100%" stopColor={tint} stopOpacity="0" />
    </radialGradient>
    {['soft', 'bright'].map(intensity =>
      <filter key={intensity} id={`${id}-${intensity}`}
        x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation={intensity === 'bright' ? 2.6 : 1.5} result="blur" />
        <feComponentTransfer in="blur" result="strongBlur">
          <feFuncA type="linear" slope={intensity === 'bright' ? 3.5 : 1.8} />
        </feComponentTransfer>
        <feFlood floodColor={base} floodOpacity={intensity === 'bright' ? .45 : .25} />
        <feComposite in2="strongBlur" operator="in" result="glow" />
        <feGaussianBlur in="SourceAlpha" stdDeviation=".9" result="edge" />
        <feComponentTransfer in="edge" result="strongEdge">
          <feFuncA type="linear" slope={intensity === 'bright' ? 3 : 1.5} />
        </feComponentTransfer>
        <feFlood floodColor={highlight} floodOpacity={intensity === 'bright' ? .6 : .3} />
        <feComposite in2="strongEdge" operator="in" result="rim" />
        <feComponentTransfer in="SourceGraphic" result="litTree">
          <feFuncR type="linear" slope={intensity === 'bright' ? 1.15 : 1.05} />
          <feFuncG type="linear" slope={intensity === 'bright' ? 1.15 : 1.05} />
          <feFuncB type="linear" slope={intensity === 'bright' ? 1.15 : 1.05} />
        </feComponentTransfer>
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .2126 .7152 .0722 0 0" result="luminance" />
        <feComponentTransfer in="luminance" result="highlights">
          <feFuncA type="linear" slope="3" intercept="-1.8" />
        </feComponentTransfer>
        <feFlood floodColor={highlight} floodOpacity={intensity === 'bright' ? .65 : .2} />
        <feComposite in2="highlights" operator="in" result="leafLight" />
        <feMerge><feMergeNode in="glow" /><feMergeNode in="rim" /><feMergeNode in="litTree" /><feMergeNode in="leafLight" /></feMerge>
      </filter>)}
  </g>
}

function GardenCanvas({ entries, positions, tiles, arranging, selected, onSelect, onMove, lighting, fit }) {
  const svgRef = useRef(null)
  const gradientPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const drag = useRef(null)
  const [preview, setPreview] = useState(null)
  const [zoom, setZoom] = useState(1)
  const tileSet = useMemo(() => new Set(tiles.map(cellKey)), [tiles])
  const trees = new Map(entries.filter(t => positions[t.id]).map(t => [cellKey(positions[t.id]), t]))
  const models = [...new Set(entries.map(treeModel))]
  const maxX = Math.max(...tiles.map(t => t.x)), maxY = Math.max(...tiles.map(t => t.y))
  const minX = -(maxY+1)*HALF_X-12
  const minY = -HALF_Y-68
  const width = (maxX+maxY+2)*HALF_X+24
  const height = (maxX+maxY+1)*HALF_Y+120
  const targetAt = event => {
    const svg = svgRef.current, matrix = svg?.getScreenCTM()
    if (!matrix) return null
    const p = svg.createSVGPoint()
    p.x = event.clientX; p.y = event.clientY
    const local = p.matrixTransform(matrix.inverse())
    const target = {
      x: Math.round((local.x/HALF_X + local.y/HALF_Y)/2),
      y: Math.round((local.y/HALF_Y - local.x/HALF_X)/2),
    }
    return tileSet.has(cellKey(target)) ? target : null
  }
  const startDrag = (event, entry) => {
    if (!arranging || event.button !== 0) return
    event.preventDefault()
    onSelect(entry.id)
    drag.current = { id: entry.id, pointer: event.pointerId, target: positions[entry.id] }
    svgRef.current.setPointerCapture(event.pointerId)
  }
  const handleMove = event => {
    if (!drag.current || event.pointerId !== drag.current.pointer) return
    const target = targetAt(event)
    drag.current.target = target
    setPreview(target)
  }
  const finishDrag = event => {
    if (!drag.current || event.pointerId !== drag.current.pointer) return
    const { id, target } = drag.current
    drag.current = null
    setPreview(null)
    if (target) onMove(id, target)
  }
  const cancelDrag = () => { drag.current = null; setPreview(null) }
  return <div className="space-y-2">
    {fit && <div className="flex flex-wrap items-center gap-2" aria-label="Plot zoom">
      <button className="btn-ghost" disabled={zoom <= 1} onClick={() => setZoom(z => Math.max(1, z - .5))}>Zoom out</button>
      <button className="btn-ghost" disabled={zoom >= 4} onClick={() => setZoom(z => Math.min(4, z + .5))}>Zoom in</button>
      <button className="btn-ghost" onClick={() => setZoom(1)}>Fit plot</button>
    </div>}
    <div className="overflow-auto rounded-xl border border-line bg-surface"
    style={{ height: 'clamp(340px, 55vh, 620px)' }} aria-label="Garden workspace">
    <svg ref={svgRef} viewBox={`${minX} ${minY} ${width} ${height}`}
      role="group" aria-label={`Garden, ${entries.length} trees in this period`}
      style={{ width: fit ? `${zoom * 100}%` : `max(100%, ${width}px)`,
        height: fit ? `${zoom * 100}%` : `max(100%, ${height}px)`, touchAction: arranging ? 'none' : 'auto' }}
      onPointerMove={handleMove} onPointerUp={finishDrag} onPointerCancel={cancelDrag}>
      <defs>
        {models.map(model => <TreeLightDefinitions key={model} prefix={gradientPrefix} model={model} />)}
      </defs>
      {tiles.map(({x,y}) => {
        const [cx,cy] = point(x,y)
        const [back,right,front,left] = [corner(x,y),corner(x+1,y),corner(x+1,y+1),corner(x,y+1)]
        const entry = trees.get(cellKey({x,y}))
        const model = entry ? treeModel(entry) : null
        const lightId = `${gradientPrefix}-light-${model}`
        const active = preview && cellKey(preview) === cellKey({x,y})
        return <g key={cellKey({x,y})}>
          {!tileSet.has(cellKey({x:x+1,y})) && <polygon points={polygon([right,front,down(front),down(right)])} fill="#785333" stroke="#65452b" />}
          {!tileSet.has(cellKey({x,y:y+1})) && <polygon points={polygon([front,left,down(left),down(front)])} fill="#93683d" stroke="#745132" />}
          <polygon points={polygon([back,right,front,left])}
            fill={['#8fbe76','#96c77d','#86b96e'][(x+2*y)%3]} stroke="#6c9e58" strokeWidth="1.2" />
          <path d={`M${cx-27} ${cy+3} l-3 -6 m3 6 l4 -7 M${cx+22} ${cy+8} l3 -6`}
            fill="none" stroke="#629b50" strokeWidth="1.8" strokeLinecap="round" />
          {(active || (arranging && entry?.id === selected)) &&
            <polygon points={polygon([back,right,front,left])} fill="#f7ce38" fillOpacity=".35" stroke="#f7ce38" strokeWidth="2.5" />}
          {entry && <g role={arranging ? 'button' : undefined} tabIndex={arranging ? 0 : undefined}
            aria-label={arranging ? `${entry.title}, ${TREE_MODELS[treeModel(entry)]}` : undefined}
            onPointerDown={e => startDrag(e, entry)}
            onFocus={() => arranging && onSelect(entry.id)}
            onClick={() => arranging && onSelect(entry.id)}
            onKeyDown={e => {
              if (!arranging) return
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(entry.id) }
              if (DIRECTIONS[e.key]) {
                e.preventDefault(); onSelect(entry.id)
                const [dx,dy] = DIRECTIONS[e.key], p = positions[entry.id]
                onMove(entry.id, { x:p.x+dx, y:p.y+dy })
              }
            }}
            style={{ cursor: arranging ? 'grab' : 'default' }}>
            <title>{TREE_MODELS[treeModel(entry)]} for {entry.title}</title>
            <ellipse cx={cx} cy={cy+4} rx="13" ry="5" fill="#426d38" opacity=".3" />
            <svg x={cx-25} y={cy-51} width="50" height="55" viewBox="0 0 50 55" overflow="visible">
              <defs>
                <mask id={`${gradientPrefix}-tree-mask-${x}-${y}`} maskUnits="userSpaceOnUse" style={{ maskType: 'alpha' }}
                  x="0" y="0" width="50" height="55">
                  <image href={`/garden-trees/tree-${treeModel(entry)}.webp`} width="50" height="55"
                    preserveAspectRatio="xMidYMax meet" />
                </mask>
              </defs>
              <image href={`/garden-trees/tree-${treeModel(entry)}.webp`} width="50" height="55"
                preserveAspectRatio="xMidYMax meet"
                filter={lighting.intensity === 'off' ? undefined :
                  `url(#${lightId}-${lighting.intensity})`} />
              {lighting.intensity !== 'off' && <g mask={`url(#${gradientPrefix}-tree-mask-${x}-${y})`}
                opacity={lighting.intensity === 'bright' ? .55 : .25} pointerEvents="none" style={{ mixBlendMode: 'color' }}>
                <rect width="50" height="55" fill={`url(#${lightId}-tint)`} />
              </g>}
              {lighting.intensity !== 'off' && <g mask={`url(#${gradientPrefix}-tree-mask-${x}-${y})`}
                opacity={lighting.intensity === 'bright' ? .25 : .12} pointerEvents="none" style={{ mixBlendMode: 'screen' }}>
                <rect width="50" height="55" fill={`url(#${lightId}-sun)`} />
                <rect width="50" height="55" fill={`url(#${lightId}-secondary)`} />
              </g>}
            </svg>
            {arranging && <rect x={cx-27} y={cy-53} width="54" height="60" fill="transparent" />}
          </g>}
        </g>
      })}
    </svg>
    </div>
  </div>
}

export default function Garden({ tasks }) {
  const [period, setPeriod] = useState('daily')
  const [anchor, setAnchor] = useState(today)
  const [extra, setExtra] = useState(() => Math.max(0, Math.min(100, Math.floor(Number(readSaved(EXTRA_KEY, 0)) || 0))))
  const [saved, setSaved] = useState(() => readSaved(POSITION_KEY, {}))
  const [periodSaved, setPeriodSaved] = useState(() => readSaved(PERIOD_POSITION_KEY, {}))
  const [lighting, setLighting] = useState(() => {
    const value = readSaved(LIGHT_KEY, {})
    return {
      intensity: ['off','soft','bright'].includes(value.intensity) ? value.intensity : 'bright',
    }
  })
  const [arranging, setArranging] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [notice, setNotice] = useState('')
  const { dated, undated } = useMemo(() => gardenEntries(tasks), [tasks])
  const dailyPositions = useMemo(() => reconcileGardenPositions(dated, saved), [dated, saved])
  const start = periodStart(anchor, period), end = movePeriod(start, period, 1)
  const periodKey = period + ':' + start
  const entries = useMemo(() => dated.filter(t => t.localDate >= start && t.localDate < end), [dated, start, end])
  const layout = useMemo(() => period === 'daily'
    ? { positions: dailyPositions, tiles: gardenTerrain(dailyPositions, extra) }
    : gardenPeriodLayout(entries, periodSaved[periodKey] || {}, extra),
  [period, dailyPositions, extra, entries, periodSaved, periodKey])
  const { positions, tiles } = layout
  useEffect(() => {
    setSaved(current => {
      const next = { ...current, ...dailyPositions }
      return JSON.stringify(current) === JSON.stringify(next) ? current : next
    })
  }, [dailyPositions])
  useEffect(() => {
    if (period === 'daily') return
    setPeriodSaved(current => {
      const next = { ...current[periodKey], ...positions }
      return JSON.stringify(current[periodKey] || {}) === JSON.stringify(next)
        ? current : { ...current, [periodKey]: next }
    })
  }, [period, periodKey, positions])
  useEffect(() => { save(POSITION_KEY, saved) }, [saved])
  useEffect(() => { save(PERIOD_POSITION_KEY, periodSaved) }, [periodSaved])
  useEffect(() => { save(EXTRA_KEY, extra) }, [extra])
  useEffect(() => { save(LIGHT_KEY, lighting) }, [lighting])
  const selected = entries.some(t => t.id === selectedId) ? selectedId : entries[0]?.id
  const label = period === 'daily' ? fmtLong(start) : period === 'weekly'
    ? `${fmtShort(start)} – ${fmtShort(shiftDate(end,-1))}`
    : period === 'monthly' ? fmtMonth(start.slice(0,7)) : start.slice(0,4)
  const weeks = period === 'monthly' ? [...new Set(entries.map(t => weekStart(t.localDate)))] : []
  const move = (id, target) => {
    const next = moveGardenTree(positions, id, target, tiles)
    if (!next) { setNotice('Choose an empty grass tile inside the garden.'); return }
    if (period === 'daily') setSaved(next)
    else setPeriodSaved(current => ({ ...current, [periodKey]: { ...current[periodKey], ...next } }))
    setNotice('Tree position saved on this device.')
  }
  const moveSelected = ([dx,dy]) => {
    if (!selected) return
    const p = positions[selected]
    move(selected, { x:p.x+dx, y:p.y+dy })
  }
  return <section className="space-y-4" aria-labelledby="garden-title">
    <div>
      <h2 id="garden-title" className="text-2xl font-bold">Garden</h2>
      <p className="text-mute">Each completed task plants a tree in your garden.</p>
    </div>
    <div className="grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-1">
      {['daily','weekly','monthly','yearly'].map(p => <button key={p} aria-pressed={period === p}
        className={`rounded-xl px-1 text-sm font-semibold capitalize ${period === p ? 'bg-raised text-accent' : 'text-mute'}`}
        onClick={() => { setPeriod(p); setNotice('') }}>{p}</button>)}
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
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-mute">Extra grass tiles</span>
        <button className="btn-ghost" aria-label="Remove extra grass tile" disabled={!extra} onClick={() => setExtra(extra-1)}>−</button>
        <span aria-live="polite">{extra}</span>
        <button className="btn-ghost" aria-label="Add extra grass tile" disabled={extra >= 100} onClick={() => setExtra(extra+1)}>+</button>
        <button className="btn-ghost" onClick={() => setExtra(0)}>Auto size</button>
        <button className="btn-secondary" aria-pressed={arranging}
          onClick={() => { setArranging(!arranging); setNotice('') }}>{arranging ? 'Done arranging' : 'Arrange trees'}</button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-mute">Glow
          <select className="field w-auto" value={lighting.intensity}
            onChange={e => setLighting({ ...lighting, intensity: e.target.value })}>
            <option value="off">Off</option><option value="soft">Soft</option><option value="bright">Bright</option>
          </select>
        </label>
        <span className="text-sm text-mute">Colors match each tree</span>
      </div>
      {arranging && <div className="space-y-2">
        <p className="text-sm text-mute">Drag a tree to an empty grass tile, or select it and use the grid controls. Each weekly, monthly and yearly plot has its own saved arrangement on this device.</p>
        {entries.length > 0 && <>
          <label className="flex flex-wrap items-center gap-2 text-sm">Tree
            <select className="field w-auto max-w-full" value={selected || ''} onChange={e => setSelectedId(e.target.value)}>
              {entries.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(DIRECTIONS).map(([key, direction]) => <button key={key} className="btn-ghost"
              aria-label={`Move selected tree ${key.replace('Arrow','').toLowerCase()} in grid`}
              onClick={() => moveSelected(direction)}>{key.replace('Arrow','')}</button>)}
          </div>
        </>}
        <button className="btn-ghost" onClick={() => {
          if (period === 'daily') setSaved({})
          else setPeriodSaved(current => ({ ...current, [periodKey]: {} }))
          setNotice('Automatic positions restored.')
        }}>Reset positions</button>
        <p role="status" className="text-sm text-mute">{notice}</p>
      </div>}
    </div>
    <div className="card space-y-3 p-4 sm:p-5">
      <GardenCanvas key={periodKey} entries={entries} positions={positions} tiles={tiles} arranging={arranging} fit={period !== 'daily'}
        selected={selected} onSelect={setSelectedId} onMove={move} lighting={lighting} />
      {!entries.length && <p className="text-mute">No trees in this period yet.</p>}
      {weeks.length > 0 && <ul className="flex flex-wrap gap-3 text-sm text-mute" aria-label="Trees by week">
        {weeks.map(w => <li key={w}>Week of {fmtShort(w)} · {entries.filter(t => weekStart(t.localDate) === w).length} trees</li>)}
      </ul>}
      {period === 'yearly' && <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4" aria-label="Months">
        {Array.from({length:12}, (_,i) => {
          const month = start.slice(0,4) + '-' + String(i+1).padStart(2,'0')
          return <button key={month} className="btn-ghost" onClick={() => { setAnchor(month+'-01'); setPeriod('monthly') }}>
            {fmtMonth(month)} · {entries.filter(t => t.localDate.startsWith(month)).length}
          </button>
        })}
      </div>}
    </div>
    {undated.length > 0 && <p className="text-sm text-mute">{undated.length} completed {undated.length === 1 ? 'task has' : 'tasks have'} no completion date and {undated.length === 1 ? 'is' : 'are'} excluded from period views.</p>}
  </section>
}
