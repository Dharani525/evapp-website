import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Instrument Serif', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          50: '#FAF9F6',
          100: '#F4F2EC',
          200: '#E7E4DC',
        },
        ink: {
          950: '#090B10',
          900: '#11141D',
          800: '#1B202E',
        },
        brand: {
          50: '#ecfdf9',
          100: '#d1f7ee',
          200: '#a3edde',
          300: '#5dd9c5',
          400: '#28b89a',
          500: '#129992',
          600: '#0e7db8',
          700: '#0a5d8e',
          800: '#084772',
          900: '#073b6b',
          950: '#041e38',
        },
      },
      borderRadius: {
        sm: '1px',
        DEFAULT: '2px',
        md: '3px',
        lg: '4px',
        xl: '6px',
        '2xl': '8px',
        '3xl': '10px',
      },
      boxShadow: {
        panel: '0 1px 2px rgba(9, 11, 16, 0.05), 0 8px 24px -12px rgba(9, 11, 16, 0.10)',
        elevated: '0 2px 6px rgba(9, 11, 16, 0.04), 0 24px 48px -18px rgba(9, 11, 16, 0.16)',
        'elevated-dark': '0 2px 8px rgba(0, 0, 0, 0.45), 0 28px 60px -18px rgba(0, 0, 0, 0.72)',
      },
    },
  },
  plugins: [typography],
};
