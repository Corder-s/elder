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
          50: "#F5FCFD",
          100: "#DDF7F8",
          200: "#BCEFF1",
          300: "#89DFE3",
          400: "#10BDB9",
          500: "#008C95",
          600: "#007982",
          700: "#006C78",
          800: "#094A57",
          900: "#102B3B",
          950: "#081A23",
        },
        primary: {
          DEFAULT: "#008C95",
          foreground: "#FFFFFF",
          deep: "#006C78",
          turquoise: "#10BDB9",
          light: "#DDF7F8",
          navy: "#102B3B",
        },
        app: {
          bg: "#F5FCFD",
          card: "#FFFFFF",
          text: "#102B3B",
          muted: "#4F6B7A",
          border: "#CBEAEC",
          success: "#4DBD75",
          warning: "#FFB52E",
          danger: "#EF5350",
          info: "#008C95",
        },
      },
      backgroundImage: {
        "teal-cta": "linear-gradient(135deg, #10BDB9 0%, #008C95 52%, #006C78 100%)",
        "teal-soft": "linear-gradient(180deg, #E8FAFB 0%, #F5FCFD 60%, #FFFFFF 100%)",
        "botanical-aura":
          "radial-gradient(circle at 20% 20%, rgba(16, 189, 185, 0.16), transparent 55%), radial-gradient(circle at 85% 80%, rgba(77, 189, 117, 0.16), transparent 55%)",
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      boxShadow: {
        soft: "0 8px 24px -6px rgba(0, 108, 120, 0.12)",
        card: "0 2px 10px -2px rgba(16, 43, 59, 0.06)",
        floating: "0 14px 32px -6px rgba(0, 140, 149, 0.30)",
        glow: "0 0 28px rgba(16, 189, 185, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
