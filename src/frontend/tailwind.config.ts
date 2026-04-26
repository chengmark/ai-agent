import path from "node:path";
import type { Config } from "tailwindcss";

const here = (...p: string[]) => path.join(__dirname, ...p);

const config: Config = {
  content: [
    here("app/**/*.{ts,tsx}"),
    here("components/**/*.{ts,tsx}"),
    here("lib/**/*.{ts,tsx}"),
  ],
  theme: {
    extend: {
      colors: {
        // Graphite Noir – anchor palette
        base: "#0F1117",
        panel: "#17191F",
        raised: "#20242C",
        hairline: "#2B303B",
        "hairline-strong": "#454B58",
        accent: "#A3A8B2",
        "accent-soft": "#C3C7CF",
        field: "#14161D",
        // Material-token parity (DESIGN.md front-matter)
        surface: "#17191F",
        "surface-dim": "#0F1117",
        "surface-bright": "#30343D",
        "surface-container-lowest": "#0B0D12",
        "surface-container-low": "#14161D",
        "surface-container": "#1A1D24",
        "surface-container-high": "#20242C",
        "surface-container-highest": "#2A2F3A",
        "on-surface": "#E6E8EE",
        "on-surface-variant": "#B8BECA",
        outline: "#7F8794",
        "outline-variant": "#2B303B",
        primary: "#3A3D45",
        "on-primary": "#FFFFFF",
        secondary: "#B8BECA",
        "on-secondary": "#17191F",
        "secondary-container": "#2F333C",
        "on-secondary-container": "#E6E8EE",
        error: "#FFB8B0",
        "on-error": "#690005",
        "error-container": "#93000a",
        "on-error-container": "#ffdad6",
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      fontSize: {
        "body-xs": ["12px", { lineHeight: "18px" }],
        "body-sm": ["13px", { lineHeight: "20px" }],
        h2: ["18px", { lineHeight: "24px", letterSpacing: "-0.01em" }],
        h1: ["24px", { lineHeight: "32px", letterSpacing: "-0.02em" }],
        "mono-label": ["12px", { lineHeight: "16px", letterSpacing: "0.02em" }],
      },
      spacing: {
        xs: "4px",
        sm: "8px",
        gutter: "14px",
        md: "16px",
        lg: "24px",
        xl: "40px",
      },
      borderRadius: {
        none: "5px",
        sharp: "5px",
        sm: "5px",
        md: "6px",
        lg: "8px",
        avatar: "12px",
      },
      borderColor: {
        DEFAULT: "#2B303B",
      },
      keyframes: {
        "caret-blink": {
          "0%,70%,100%": { opacity: "1" },
          "20%,50%": { opacity: "0" },
        },
        "pulse-dot": {
          "0%,100%": { opacity: "0.3" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "caret-blink": "caret-blink 1.2s infinite",
        "pulse-dot": "pulse-dot 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
