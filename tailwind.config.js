/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#FFFFFF',
        card: '#F8FAFC',
        'card-border': '#E2E8F0',
        accent: '#4A7DFF',
        'accent-purple': '#7C3AED',
        'text-primary': '#0F172A',
        'text-secondary': '#475569',
        'text-tertiary': '#94A3B8',
        'ring-bg': '#F1F5F9',
        macro: {
          protein: '#4ADE80',
          carbs: '#FACC15',
          fat: '#FB923C',
        },
      },
    },
  },
  plugins: [],
};
