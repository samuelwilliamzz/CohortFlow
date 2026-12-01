import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-jakarta)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        navy: "#0B102E",
        "navy-elevated": "#141B41",
        indigo: {
          DEFAULT: "#5B50EC",
          50: "#EEF0FF",
          100: "#E0E4FF",
          200: "#C6CCFF",
          300: "#A2A9FF",
          400: "#7B7EF8",
          500: "#5B50EC",
          600: "#4C40DB",
          700: "#4035BF",
          800: "#352D9A",
          900: "#2C2777",
          950: "#1B1748",
        },
        "indigo-hover": "#493ED6",
        canvas: "#F8F9FC",
        border: "#E2E8F0",
      },
      boxShadow: {
        soft: "0 12px 32px rgba(11, 16, 46, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
