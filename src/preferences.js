export const DEFAULT_PREFERENCES = { appearance: 'system', textSize: 'normal', contrast: false, reducedMotion: false, sounds: true }
export const PREFERENCES_KEY = 'yana-preferences'
export function readPreferences() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}')
    return {
      appearance: ['system','light','dark'].includes(p.appearance) ? p.appearance : 'system',
      textSize: ['normal','large','larger'].includes(p.textSize) ? p.textSize : 'normal',
      contrast: p.contrast === true, reducedMotion: p.reducedMotion === true, sounds: p.sounds !== false,
    }
  } catch { return { ...DEFAULT_PREFERENCES } }
}
export function savePreferences(p) {
  try { localStorage.setItem(PREFERENCES_KEY, JSON.stringify(p)) } catch {}
  window.dispatchEvent(new Event('yana-preferences-change'))
}
