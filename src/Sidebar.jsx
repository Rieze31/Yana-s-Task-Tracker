import { Icon } from './Icon'

const primary = [['daily', 'Planner'], ['calendar', 'Calendar'], ['garden', 'Garden'], ['report', 'Report']]
const tools = [['readings', 'Readings'], ['focus', 'Focus timer']]

export default function Sidebar({ view, query, onSearch, onNavigate }) {
  const links = (items) => items.map(([key, label]) => (
    <button key={key} type="button" className={`sidebar-link ${view === key ? 'is-active' : ''}`}
      aria-current={view === key ? 'page' : undefined} onClick={() => onNavigate(key)}>
      <Icon name={key} /><span>{label}</span>
    </button>
  ))
  return <aside className="desktop-sidebar" aria-label="Workspace menu">
    <div className="sidebar-brand">
      <span className="brand-mark"><Icon name="daily" /></span>
      <div><strong>Baby Yana’s</strong><span>Task Tracker</span></div>
    </div>
    <label className="sidebar-search">
      <Icon name="search" />
      <input type="search" value={query} onChange={e => onSearch(e.target.value)} placeholder="Search tasks" aria-label="Search tasks" />
    </label>
    <nav aria-label="Workspace navigation" className="sidebar-navigation">
      <p className="sidebar-label">Workspace</p>
      {links(primary)}
      <p className="sidebar-label sidebar-divider">Tools</p>
      {links(tools)}
      <div className="sidebar-bottom">{links([['settings', 'Settings']])}</div>
    </nav>
  </aside>
}
