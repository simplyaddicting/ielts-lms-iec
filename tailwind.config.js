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
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          bg: '#F7F4EE',
          card: '#FDFBF7',
          raised: '#EFE9DF',
          ink: '#1F1B16',
          secondary: '#5E554A',
          muted: '#7B7266',
        },
        brand: {
          50: '#F5F3FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#6D28D9',
          600: '#5B21B6',
          700: '#4C1D95',
          800: '#3B0764',
          900: '#2E1065',
          950: '#1F1B16',
        },
        accent: {
          50: '#F5F3FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#6D28D9',
          600: '#5B21B6',
          700: '#5B21B6',
        }
      },
      boxShadow: {
        'soft': '0 1px 2px rgba(31, 27, 22, 0.05)',
        'card': '0 1px 2px rgba(31, 27, 22, 0.05)',
        'floating': '0 8px 24px rgba(31, 27, 22, 0.08)',
        'glow-purple': '0 1px 2px rgba(31, 27, 22, 0.05)',
        'glow-orange': '0 1px 2px rgba(31, 27, 22, 0.05)',
      }
    },
  },
  plugins: [],
}
