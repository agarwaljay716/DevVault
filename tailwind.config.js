/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          950: '#090D16',
          900: '#111827',
          700: '#334155',
          600: '#475569',
          500: '#64748B',
          400: '#94A3B8',
        },
        vault: {
          blue: '#4361EE',
          sky: '#5E81F4',
          indigo: '#3651D4',
          cyan: '#22D3EE',
          violet: '#8B5CF6',
          soft: '#EEF2FF',
          ice: '#EBF3FF',
        },
      },
      boxShadow: {
        card: '0 8px 30px -6px rgba(67, 97, 238, 0.10), 0 2px 8px -2px rgba(15, 23, 42, 0.05)',
        float: '0 22px 50px -12px rgba(67, 97, 238, 0.22), 0 6px 18px -4px rgba(15, 23, 42, 0.07)',
        pill: '0 12px 28px -6px rgba(67, 97, 238, 0.35)',
        glow: '0 0 40px -8px rgba(34, 211, 238, 0.45)',
        spatial:
          '0 24px 60px -15px rgba(67, 97, 238, 0.18), 0 8px 20px -6px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
      },
    },
  },
  plugins: [],
};
