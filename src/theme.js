import { readPreferences } from './preferences'
const media = window.matchMedia('(prefers-color-scheme: dark)')
function apply() {
  const appearance = readPreferences().appearance
  document.documentElement.dataset.theme = appearance === 'system' ? (media.matches ? 'dark' : 'light') : appearance
}
apply()
media.addEventListener('change', apply)
window.addEventListener('yana-preferences-change', apply)
