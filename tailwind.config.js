const colors = Object.fromEntries(['bg','ink','surface','raised','line','cream','gold','silver','mute','accent','danger'].map(k => [k, 'rgb(var(--color-'+k+') / <alpha-value>)']))
/** Semantic colors follow the selected appearance. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: { colors, fontSize: { xs: ['0.875rem', { lineHeight: '1.25rem' }] }, fontFamily: { sans: ['-apple-system','BlinkMacSystemFont','"Segoe UI"','system-ui','sans-serif'] } } },
  plugins: [],
}
