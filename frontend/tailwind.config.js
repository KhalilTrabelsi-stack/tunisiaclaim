/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        tc: {
          red: '#E70013',
          'red-dark': '#B8000F',
          beige: '#F5E6D3',
          'beige-dark': '#EAD9C2',
          ink: '#1C1917',
          sand: '#FAF6EF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Fraunces', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(28,25,23,.08), 0 4px 16px rgba(28,25,23,.06)',
      },
    },
  },
  plugins: [],
};
