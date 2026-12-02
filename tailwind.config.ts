import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // AbuPay brand — royal blue (from the logo wordmark #082789)
        primary: {
          50:  '#EEF1FC',
          100: '#DDE2F9',
          200: '#B6BEF0',
          300: '#8590E6',
          400: '#5061D6',
          500: '#2A49C0',
          600: '#1536A1',
          700: '#082789', // logo wordmark
          800: '#07206F',
          900: '#061B5E',
        },
        // AbuPay accent — gold (from the logo tassel/seal #C78F13)
        accent: {
          50:  '#FBF3DE',
          100: '#F6E4B3',
          200: '#EECF7E',
          300: '#E4B948',
          400: '#D7A21F',
          500: '#C78F13',
          600: '#A5740E',
          700: '#835A0A',
          800: '#5E4007',
          900: '#3D2A03',
        },
        brand: {
          bg: '#F7F8FC',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in':  'fadeIn 0.4s ease-in',
        'slide-up': 'slideUp 0.4s ease-out',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { transform: 'translateY(16px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
      },
    },
  },
  plugins: [],
};

export default config;
