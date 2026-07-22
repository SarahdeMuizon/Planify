/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Palette principale : bleu marine → violet foncé
        celadon: {
          50:  '#f3f2fb',
          100: '#e7e4f7',
          200: '#c8c1ee',
          300: '#a99fe2',
          400: '#8676d1',
          500: '#6656c2',
          600: '#5344a5',
          700: '#403382',
          800: '#2d2360',
          900: '#191238',
        },
        // Accent violet vif, utilisé pour les mises en avant (aujourd'hui, onglet actif)
        taupe: {
          DEFAULT: '#9b4fe0',
          light:   '#c98cf2',
          dark:    '#7327b3',
        },
      },
    },
  },
  plugins: [],
};
