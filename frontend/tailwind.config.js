/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Everything is derived from the logo's gold.
      colors: {
        paper: '#FDFBF6', // page background
        champagne: '#F4ECDC', // tinted sections
        gold: '#B98F41', // the logo gold: lines, icons, large ornaments
        bronze: '#86652A', // the same gold, deep enough for text, buttons and solid panels
        umber: '#33270F', // headings and body text
      },
      fontFamily: {
        display: ['"Gilda Display"', 'Georgia', 'serif'],
        script: ['"Pinyon Script"', 'cursive'],
        sans: ['"Jost"', 'Futura', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
