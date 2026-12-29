/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        trimly: {
          primary: '#0F172A',
          accent: '#10B981',
          accentDark: '#059669',
          surface: '#F8FAFC',
        },
      },
    },
  },
  plugins: [],
};
