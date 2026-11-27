/** @type {import('tailwindcss').Config} */
// Design tokens live in src/styles/tokens.css; Tailwind maps to them so both stay in sync.
module.exports = {
  blocklist: ["overline"],
  darkMode: ["class"],
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    screens: { sm: "640px", md: "768px", lg: "1024px", xl: "1280px", "2xl": "1536px" },
    extend: {
      fontFamily: {
        display: ["var(--fin-font-display)"],
        sans: ["var(--fin-font-body)"],
        mono: ["var(--fin-font-mono)"],
      },
      colors: {
        ink: { DEFAULT: "var(--fin-ink)", 2: "var(--fin-ink-2)" },
        slate: { DEFAULT: "var(--fin-slate)" },
        muted: { DEFAULT: "var(--fin-mist)", foreground: "var(--fin-muted)" },
        dim: "var(--fin-muted)",
        electric: { DEFAULT: "var(--fin-electric)", hover: "var(--fin-electric-hover)", deep: "var(--fin-electric-deep)" },
        cyan: { DEFAULT: "var(--fin-cyan)", ink: "var(--fin-cyan-ink)", wash: "var(--fin-cyan-wash)" },
        flare: { DEFAULT: "var(--fin-flare)", ink: "var(--fin-flare-ink)", wash: "var(--fin-flare-wash)" },
        violet: { DEFAULT: "var(--fin-violet)" },
        line: { DEFAULT: "var(--fin-line)", strong: "var(--fin-line-strong)" },
        mist: "var(--fin-mist)",
        ice: "var(--fin-ice)",
        border: "var(--fin-line)",
        input: "var(--fin-line-strong)",
        ring: "var(--fin-electric)",
        background: "#FFFFFF",
        foreground: "var(--fin-ink)",
        primary: { DEFAULT: "var(--fin-electric)", foreground: "#FFFFFF" },
        secondary: { DEFAULT: "var(--fin-mist)", foreground: "var(--fin-ink)" },
        accent: { DEFAULT: "var(--fin-ice)", foreground: "var(--fin-ink)" },
        popover: { DEFAULT: "#FFFFFF", foreground: "var(--fin-ink)" },
        card: { DEFAULT: "#FFFFFF", foreground: "var(--fin-ink)" },
        destructive: { DEFAULT: "#B91C1C", foreground: "#FFFFFF" },
      },
      borderRadius: { lg: "var(--fin-radius-lg)", md: "var(--fin-radius-md)", sm: "var(--fin-radius-sm)" },
      boxShadow: { panel: "var(--fin-shadow-panel)", float: "var(--fin-shadow-float)", lift: "var(--fin-shadow-lift)" },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
        rise: { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        rise: "rise .5s cubic-bezier(.2,.7,.2,1) both",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
