/** @type {import('tailwindcss').Config} */
module.exports = {
  // Вказуємо шлях до ВСІХ файлів, де є класи
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        'av-blue': '#003399',
        'av-orange': '#f97316',
      },
    },
  },
  plugins: [],
};