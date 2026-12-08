/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        plum: {
          950: '#10140F',
          900: '#171C16',
          850: '#1D241C',
          800: '#273026',
          750: '#313C30',
          700: '#3E4A3C',
          600: '#596557',
          500: '#758073',
        },
        mauve: {
          100: '#FBF8EF',
          200: '#EEE9DC',
          300: '#D8D2C5',
          400: '#AAA99F',
          500: '#858A81',
          600: '#687066',
          700: '#50584E',
          800: '#394137',
          900: '#242B23',
        },
        agri: {
          DEFAULT: '#416A45',
          dark: '#294B30',
          medium: '#416A45',
          light: '#5F875F',
          emerald: '#76A56F',
          bright: '#8AB981',
          hover: '#527A53',
          soft: 'rgba(65, 106, 69, 0.15)',
        },
        amber: {
          alert: '#F59E0B',
          soft: 'rgba(245, 158, 11, 0.15)',
        },
        coral: {
          fever: '#EF4444',
          soft: 'rgba(239, 68, 68, 0.15)',
        }
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
      boxShadow: {
        'glow-green': '0 0 25px -5px rgba(46, 125, 91, 0.5)',
        'glow-mauve': '0 0 25px -5px rgba(156, 124, 140, 0.4)',
        'glow-red': '0 0 25px -5px rgba(239, 68, 68, 0.4)',
        'card-plum': '0 8px 30px rgba(15, 11, 20, 0.6)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'scan-line': 'scanline 2.5s ease-in-out infinite',
      },
      keyframes: {
        scanline: {
          '0%, 100%': { transform: 'translateY(0%)' },
          '50%': { transform: 'translateY(100%)' },
        }
      }
    },
  },
  plugins: [],
}
