/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        zyvera: {
          softwhite: '#FAF9FF',
          white: '#FFFFFF',
          aurora: '#F5F2FC',
          mist: '#F1ECFA',
          light: '#EDE6FF',
          lavender: '#C7AEFF',
          purple: '#9670E8',
          purpleDark: '#7C53D8',
          ink: '#242033',
          muted: '#777184',
        },
      },
      fontFamily: {
        sans: ['Geist', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Geist', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        porcelain: '0 2px 12px -2px rgba(36, 32, 51, 0.04), 0 1px 3px rgba(150, 112, 232, 0.05)',
        'porcelain-hover':
          '0 14px 32px -10px rgba(150, 112, 232, 0.16), 0 4px 12px -4px rgba(36, 32, 51, 0.05)',
        aurora: '0 24px 60px -18px rgba(150, 112, 232, 0.20)',
        cta: '0 8px 22px -6px rgba(150, 112, 232, 0.45)',
      },
    },
  },
  plugins: [],
};
