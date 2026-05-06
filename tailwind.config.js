/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        board: {
          felt: '#1a8c7e',
          frame: '#a07550',
          light: '#d6b58a',
          dark: '#6b3f1f',
          accent: '#c89764',
        },
        checker: {
          white: '#f4ede1',
          'white-rim': '#a89880',
          black: '#222021',
          'black-rim': '#0a0a0a',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 40px rgba(0,0,0,0.35)',
      },
      animation: {
        'pulse-glow': 'pulseGlow 1.6s ease-in-out infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
