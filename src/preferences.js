export const DEFAULT_PREFERENCES = { appearance: 'system', textSize: 'normal', contrast: false, reducedMotion: false, sounds: true }
export const PREFERENCES_KEY = 'yana-preferences'
export function readPreferences() {
  try { return { ...DEFAULT_PREFERENCES, ...JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}') } }
  catch { return { ...DEFAULT_PREFERENCES } }
}
