import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        brand: {
          50: "#F0F7F7",
          100: "#DDF0EE",
          200: "#BBE0DD",
          300: "#89C9C3",
          400: "#47AEA5",
          500: "#168C83",
          600: "#147A72",
          700: "#123B4A",
          800: "#0F303C",
          900: "#0B242E",
          950: "#071820",
        },
        primary: {
          DEFAULT: "#123B4A",
          foreground: "#FFFFFF",
          deep: "#0B242E",
          light: "#E6F4F3",
          secondary: "#168C83",
        },
        app: {
          bg: "#F5F7FA",
          card: "#FFFFFF",
          text: "#172B3A",
          muted: "#516472",
          border: "#DCE4EA",
          success: "#15803D",
          warning: "#B45309",
          danger: "#DC3545",
          info: "#0369A1",
        },
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        soft: "0 4px 16px -2px rgba(18, 59, 74, 0.08)",
        card: "0 1px 4px 0 rgba(18, 59, 74, 0.06)",
        floating: "0 10px 26px -5px rgba(18, 59, 74, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
