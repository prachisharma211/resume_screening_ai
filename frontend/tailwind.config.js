/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0F1729",
          light: "#182338",
          lighter: "#243147",
        },
        surface: "#F7F8FA",
        signal: {
          DEFAULT: "#0EA5A4",
          dark: "#0B8180",
          light: "#CFF7F6",
        },
        shortlisted: "#16A34A",
        review: "#D97706",
        rejected: "#DC2626",
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(15, 23, 41, 0.06), 0 1px 2px rgba(15, 23, 41, 0.04)",
        popover: "0 10px 40px rgba(15, 23, 41, 0.15)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: 0, transform: "translateY(6px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        "ring-fill": {
          "0%": { strokeDashoffset: "var(--ring-circumference)" },
          "100%": { strokeDashoffset: "var(--ring-offset)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.35s ease-out both",
        "ring-fill": "ring-fill 1s cubic-bezier(0.65,0,0.35,1) forwards",
      },
    },
  },
  plugins: [],
}
