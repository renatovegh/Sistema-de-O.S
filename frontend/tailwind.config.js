/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#17243a',
        muted: '#718096',
        brand: {
          50: '#eef5ff',
          100: '#dceaff',
          500: '#3277e5',
          600: '#2167d4',
          700: '#1b55b4',
        },
      },
      boxShadow: {
        card: '0 12px 35px rgba(27, 49, 83, 0.07)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
