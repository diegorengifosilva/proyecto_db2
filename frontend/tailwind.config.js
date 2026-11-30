/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        peru: {
          50: '#fdf2f2',
          100: '#fde8e8',
          200: '#fbd5d5',
          300: '#f8b4b4',
          400: '#f98080',
          500: '#d91e18', // Rojo Bandera del Perú
          600: '#b81414',
          700: '#9b1111',
          800: '#771d1d',
          900: '#4a1111',
        }
      }
    },
  },
  plugins: [],
}

