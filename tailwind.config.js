const colors = Object.fromEntries(['bg','ink','surface','raised','line','cream','gold','silver','mute','accent','danger'].map(k => [k, 'rgb(var(--color-'+k+') / <alpha-value>)']))
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors,
    fontFamily: { sans: ['"Smooch Sans"','-apple-system','BlinkMacSystemFont','"Segoe UI"','system-ui','sans-serif'] },
    fontSize: { xs: ['1rem', {lineHeight:'1.35rem'}], sm: ['1.125rem',{lineHeight:'1.5rem'}],
      base: ['1.25rem',{lineHeight:'1.75rem'}], lg: ['1.5rem',{lineHeight:'2rem'}],
      xl: ['1.875rem',{lineHeight:'2.25rem'}], '2xl': ['2.25rem',{lineHeight:'2.6rem'}],
      '3xl': ['2.75rem',{lineHeight:'3rem'}] }
  } },
  plugins: [],
}
