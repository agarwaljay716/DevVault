/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'Segoe UI', 'Noto Sans', 'Noto Sans Arabic', 'Noto Sans Hebrew', 'Noto Sans Devanagari', 'Noto Sans JP', 'Noto Sans KR', 'Noto Sans SC', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Plus Jakarta Sans', 'Segoe UI', 'Noto Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        xs: ['12px', { lineHeight: '16px' }],
        sm: ['14px', { lineHeight: '20px' }],
        base: ['16px', { lineHeight: '24px' }],
        xl: ['20px', { lineHeight: '28px' }],
        '2xl': ['24px', { lineHeight: '32px' }],
        '3xl': ['32px', { lineHeight: '40px' }],
        '4xl': ['48px', { lineHeight: '52px' }],
      },
      colors: {
        brand: {
          1: '#1C232B',
          2: '#2A3440',
          3: '#4B5561',
          4: '#66707A',
          5: '#DCE2E8',
          6: '#F1F3F5',
        },
        ink: {
          950: '#12161B',
          900: '#1C232B',
          700: '#4B5561',
          600: '#66707A',
          500: '#7A848E',
          400: '#9AA5B1',
        },
        dv: {
          bg: '#F2F4F3',
          'bg-dark': '#080B0A',
          surface: '#FFFFFF',
          'surface-dark': '#131816',
          elevated: '#FFFFFF',
          'elevated-dark': '#1A201D',
          text: '#0F1512',
          'text-dark': '#EFF5F1',
          muted: '#5A6A62',
          'muted-dark': '#8FA39A',
          faint: '#75857B',
          'faint-dark': '#7A8B82',
          border: '#D8DFDB',
          'border-dark': '#243029',
        },
        vault: {
          blue: '#059669',
          'blue-dark': '#34D399',
          sky: '#6EE7B7',
          indigo: '#059669',
          cyan: '#14B8A6',
          violet: '#0F766E',
          soft: '#E9EFEC',
          ice: '#EDF3F0',
        },
      },
      boxShadow: {
        // Layered "real material" shadows: contact (tight) + ambient (wide) + key light (offset)
        card: 'inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 1px 2px rgba(10, 18, 15, 0.07), 0 10px 26px -14px rgba(8, 32, 24, 0.22), 0 24px 44px -28px rgba(8, 32, 24, 0.18)',
        float: 'inset 0 1px 0 rgba(255, 255, 255, 0.7), 0 2px 4px rgba(10, 18, 15, 0.06), 0 18px 40px -16px rgba(8, 32, 24, 0.28), 0 36px 64px -32px rgba(8, 32, 24, 0.22)',
        pill: 'inset 0 1px 0 rgba(255, 255, 255, 0.7), 0 1px 2px rgba(8, 32, 24, 0.08), 0 6px 14px -8px rgba(8, 32, 24, 0.18)',
        glow: '0 0 0 1px rgba(16, 185, 129, 0.28), 0 0 32px -8px rgba(16, 185, 129, 0.45)',
        spatial: 'inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 2px 6px rgba(10, 18, 15, 0.06), 0 22px 48px -22px rgba(8, 32, 24, 0.26), 0 44px 80px -40px rgba(8, 32, 24, 0.2)',
        // Physical key press: solid bottom edge that collapses on :active (see .dv-btn-3d)
        key: 'inset 0 1px 0 rgba(255, 255, 255, 0.35), inset 0 -2px 0 rgba(6, 20, 16, 0.22), 0 4px 0 rgba(4, 32, 24, 0.55), 0 14px 28px -12px rgba(16, 185, 129, 0.65)',
        stage: 'inset 0 1px 0 rgba(255, 255, 255, 0.75), inset 0 -18px 36px -24px rgba(8, 32, 24, 0.18), 0 2px 4px rgba(10, 18, 15, 0.05), 0 30px 60px -28px rgba(8, 32, 24, 0.32), 0 60px 110px -50px rgba(16, 185, 129, 0.28)',
      },
    },
  },
  plugins: [],
};
