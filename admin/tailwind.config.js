/** @type {import('tailwindcss').Config} */
// Same brand tokens as the public website (frontend/tailwind.config.js).
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0A0A0A',
        ink2: '#141210',
        gold: '#D4AF37',
        'gold-light': '#F1D27A',
        champagne: '#E8D5A8',
        ivory: '#FBF8F2',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        sans: ['"Montserrat"', 'sans-serif'],
      },
      backgroundImage: {
        'ink-gradient': 'linear-gradient(180deg, #0A0A0A 0%, #1a1410 100%)',
      },
      boxShadow: {
        'gold-sm': '0 0 12px rgba(212,175,55,0.25)',
      },
    },
  },
  plugins: [],
}
