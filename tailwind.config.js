/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        s1: 'rgb(var(--s1) / <alpha-value>)',
        s2: 'rgb(var(--s2) / <alpha-value>)',
        tx: 'rgb(var(--tx) / <alpha-value>)',
        mut: 'rgb(var(--mut) / <alpha-value>)',
        line: 'var(--line)',
        blue: { DEFAULT: '#2563EB' },
        sky: { DEFAULT: '#38BDF8' },
        gold: { DEFAULT: '#FFC300' },
        goldt: 'rgb(var(--goldt) / <alpha-value>)',
        skyt: 'rgb(var(--skyt) / <alpha-value>)',
      },
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'] },
      borderRadius: { card: '16px' },
    },
  },
  plugins: [],
}
