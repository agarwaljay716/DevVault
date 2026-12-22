/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        brand: {
          1: '#0F1115',
          2: '#2A2F36',
          3: '#4B5563',
          4: '#9CA3AF',
          5: '#D1D5DB',
          6: '#F3F4F6',
        },
        ink: {
          950: '#0F1115',
          900: '#2A2F36',
          700: '#4B5563',
          600: '#4B5563',
          500: '#9CA3AF',
          400: '#9CA3AF',
        },
        vault: {
          blue: '#2A2F36',
          sky: '#4B5563',
          indigo: '#0F1115',
          cyan: '#9CA3AF',
          violet: '#4B5563',
          soft: '#F3F4F6',
          ice: '#F3F4F6',
        },
      },
      boxShadow: {
        card: '0 10px 30px -12px rgba(15, 17, 21, 0.18)',
        float: '0 20px 45px -16px rgba(15, 17, 21, 0.28)',
        pill: '0 10px 24px -10px rgba(15, 17, 21, 0.35)',
        glow: '0 0 0 1px rgba(209, 213, 219, 0.25)',
        spatial: '0 24px 60px -20px rgba(15, 17, 21, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
      },
    },
  },
  plugins: [],
};
