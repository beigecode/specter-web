import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "var(--paper)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        hairline: "var(--hairline)",
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      fontFamily: {
        display: ["var(--font-newsreader)", "serif"],
        sans: ["var(--font-ibm-plex-sans)", "sans-serif"],
        mono: ["var(--font-ibm-plex-mono)", "monospace"],
        handwriting: ["var(--font-caveat)", "cursive"],
      },
      keyframes: {
        "slide-up": {
          "0%": { transform: "translateY(100%)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "number-tick": {
          "0%": { transform: "translateY(-100%)", opacity: "0" },
          "50%": { transform: "translateY(0)", opacity: "1" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "ghost-flicker": {
          "0%, 100%": { opacity: "0.15" },
          "5%": { opacity: "0.5" },
          "10%": { opacity: "0.2" },
          "15%": { opacity: "0.7" },
          "20%": { opacity: "0.25" },
          "25%": { opacity: "0.4" },
          "30%": { opacity: "0.1" },
          "35%": { opacity: "0.6" },
          "40%": { opacity: "0.3" },
          "50%": { opacity: "0.5" },
          "60%": { opacity: "0.2" },
          "70%": { opacity: "0.45" },
          "80%": { opacity: "0.15" },
          "90%": { opacity: "0.35" },
        },
        "ghost-drift": {
          "0%": { transform: "translate(0, 0) rotate(0deg)" },
          "25%": { transform: "translate(2px, -1px) rotate(0.5deg)" },
          "50%": { transform: "translate(-1px, 1px) rotate(-0.3deg)" },
          "75%": { transform: "translate(1px, -2px) rotate(0.2deg)" },
          "100%": { transform: "translate(0, 0) rotate(0deg)" },
        },
      },
      animation: {
        "slide-up": "slide-up 0.4s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
        "number-tick": "number-tick 0.3s ease-out",
        shimmer: "shimmer 2s infinite linear",
        "ghost-flicker": "ghost-flicker 4s ease-in-out infinite",
        "ghost-drift": "ghost-drift 8s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;


