/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#F5F3FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#7C3AED',
          600: '#6D28D9',
          700: '#5B21B6',
          800: '#4C1D95',
          900: '#2E1065',
          950: '#1E1145',
        },
        accent: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
          300: '#FDBA74',
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C',
        }
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(46, 16, 101, 0.06)',
        'card': '0 2px 12px -2px rgba(46, 16, 101, 0.08)',
        'glow-purple': '0 8px 24px -4px rgba(109, 40, 217, 0.28)',
        'glow-orange': '0 8px 24px -4px rgba(249, 115, 22, 0.3)',
      }
    },
  },
  plugins: [],
}
