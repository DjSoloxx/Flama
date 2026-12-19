/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0a0f',
        s1: '#14141c',
        s2: '#1d1d28',
        s3: '#2a2a38',
        tx: '#f4f3f8',
        mut: '#a09fb0',
        acc: '#ff6a55',
        acc2: '#ff3d81',
      },
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'] },
    },
  },
  plugins: [],
}
