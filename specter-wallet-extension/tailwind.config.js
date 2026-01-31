/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,ts,jsx,tsx}', './popup.html'],
  theme: {
    extend: {
      colors: {
        // Ledger / Receipt Luxe - Monochrome Theme
        paper: '#0a0a0a',
        ink: '#fafafa',
        muted: '#a3a3a3',
        hairline: '#262626',
      },
      fontFamily: {
        sans: ['IBM Plex Sans', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
      animation: {
        'ghost-drift': 'ghost-drift 6s ease-in-out infinite',
        'ghost-flicker': 'ghost-flicker 4s ease-in-out infinite',
        shimmer: 'shimmer 2s infinite linear',
      },
      keyframes: {
        'ghost-drift': {
          '0%': { transform: 'translate(0, 0) rotate(0deg)' },
          '25%': { transform: 'translate(1px, -1px) rotate(0.3deg)' },
          '50%': { transform: 'translate(-1px, 0.5px) rotate(-0.2deg)' },
          '75%': { transform: 'translate(0.5px, -1px) rotate(0.1deg)' },
          '100%': { transform: 'translate(0, 0) rotate(0deg)' },
        },
        'ghost-flicker': {
          '0%, 100%': { opacity: '0.7' },
          '5%': { opacity: '1' },
          '10%': { opacity: '0.75' },
          '15%': { opacity: '0.95' },
          '20%': { opacity: '0.8' },
          '50%': { opacity: '0.9' },
          '80%': { opacity: '0.7' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
