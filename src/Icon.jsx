const paths = {
  daily: 'M5 5h14v15H5z M8 9h8 M8 13h8 M8 17h5',
  calendar: 'M4 7h16v13H4z M4 10h16 M8 4v5 M16 4v5',
  garden: 'M12 20v-8 M12 15C5 15 4 10 4 6c6 0 8 3 8 9 M12 12c0-6 4-8 8-8 0 5-3 9-8 9',
  report: 'M4 20h16 M7 17v-5 M12 17V5 M17 17V9',
  more: 'M5 12h1 M11.5 12h1 M18 12h1',
  readings: 'M4 5c4-1 6 0 8 2 2-2 4-3 8-2v13c-4-1-6 0-8 2-2-2-4-3-8-2z M12 7v13',
  focus: 'M9 3h6 M12 7v5l3 2 M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.5 5.5l1.5 1.5 M17 17l1.5 1.5 M5.5 18.5 7 17 M17 7l1.5-1.5'
}
export function Icon({ name }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}
