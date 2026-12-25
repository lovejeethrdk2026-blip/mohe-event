/** @type {import('tailwindcss').Config} */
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
        maroon: '#3B0F0F',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        script: ['"Cormorant Garamond"', 'serif'],
        sans: ['"Montserrat"', 'sans-serif'],
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #D4AF37 0%, #F1D27A 45%, #B8860B 100%)',
        'ink-gradient': 'linear-gradient(180deg, #0A0A0A 0%, #1a1410 100%)',
      },
      boxShadow: {
        gold: '0 0 30px rgba(212,175,55,0.35)',
        'gold-sm': '0 0 12px rgba(212,175,55,0.25)',
      },
      animation: {
        shimmer: 'shimmer 3s linear infinite',
        float: 'float 6s ease-in-out infinite',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
      },
    },
  },
  plugins: [],
}
