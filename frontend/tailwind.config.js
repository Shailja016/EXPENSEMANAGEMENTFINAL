/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Coastal-inspired color palette
        coastal: {
          50: '#f0f7f7',
          100: '#d9eaea',
          200: '#b8d8d8',
          300: '#8fbfbf',
          400: '#6ba5a5',
          500: '#528a8a',
          600: '#427070',
          700: '#385a5a',
          800: '#324b4b',
          900: '#2d4040',
        },
        shell: {
          50: '#faf9f7',
          100: '#f4f2ed',
          200: '#e8e3d8',
          300: '#d9d1bf',
          400: '#c7baa0',
          500: '#b8a888',
          600: '#a89670',
          700: '#8b785c',
          800: '#73644e',
          900: '#5f5242',
        },
        ocean: {
          50: '#e8f4f8',
          100: '#d1e9f1',
          200: '#a3d3e3',
          300: '#75bdd5',
          400: '#47a7c7',
          500: '#2d8fb3',
          600: '#257292',
          700: '#1c5570',
          800: '#13384e',
          900: '#0a1b2c',
        }
      }
    },
  },
  plugins: [],
}

