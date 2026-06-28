/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0b0d10',
        panel: '#14171c',
        border: '#262b33',
        accent: '#5b8cff',
        muted: '#8a93a3',
        danger: '#e5484d',
        success: '#3ecf8e',
      },
    },
  },
  plugins: [],
};
