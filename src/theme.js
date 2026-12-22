import { readPreferences, PREFERENCES_KEY } from './preferences'
const media = window.matchMedia('(prefers-color-scheme: dark)')
function apply() {
  const p = readPreferences(), root = document.documentElement
  root.dataset.theme = p.appearance === 'system' ? (media.matches ? 'dark' : 'light') : p.appearance
  root.dataset.size = p.textSize
  root.dataset.contrast = String(p.contrast)
  root.dataset.motion = p.reducedMotion ? 'reduced' : 'system'
}
apply()
media.addEventListener('change', apply)
window.addEventListener('yana-preferences-change', apply)
window.addEventListener('storage', e => { if (e.key === PREFERENCES_KEY || e.key === null) apply() })
