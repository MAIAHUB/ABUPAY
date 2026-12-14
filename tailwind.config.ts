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
        // MegaPay charcoal wordmark (#31312F).
        primary: {
          50:  '#F6F5F2',
          100: '#E9E8E3',
          200: '#D2D0C8',
          300: '#ACAAA1',
          400: '#77766F',
          500: '#54534E',
          600: '#41403C',
          700: '#31312F',
          800: '#252523',
          900: '#1A1A19',
        },
        // MegaPay logo gold (#C1994D), with darker shades for text.
        accent: {
          50:  '#FBF3DE',
          100: '#F6E4B3',
          200: '#EECF7E',
          300: '#E4B948',
          400: '#D7A21F',
          500: '#C1994D',
          600: '#94702E',
          700: '#74531D',
          800: '#5E4007',
          900: '#3D2A03',
        },
        brand: {
          bg: '#FAF8F3',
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
