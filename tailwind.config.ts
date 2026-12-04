import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        skin: {
          bg: "var(--skin-bg)",
          surface: "var(--skin-surface)",
          primary: "var(--skin-primary)",
          text: "var(--skin-text)",
          muted: "var(--skin-muted)",
          border: "var(--skin-border)",
          "on-primary": "var(--skin-on-primary)",
          accent: "var(--skin-accent)",
          sea: "var(--skin-sea)",
          forest: "var(--skin-forest)",
          sun: "var(--skin-sun)",
          cream: "var(--skin-cream)",
          ink: "var(--skin-ink)",
        },
      },
      fontFamily: {
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        skin: "var(--skin-radius)",
      },
    },
  },
  plugins: [],
};

export default config;
