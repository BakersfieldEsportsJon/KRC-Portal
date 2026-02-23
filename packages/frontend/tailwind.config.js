/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        krc: {
          red: '#C41E3A',
          black: '#1A1A1A',
          success: '#16A34A',
          warning: '#D97706',
        },
      },
    },
  },
  plugins: [],
};
