import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Ironman command console palette — doctrine-locked
        bg: "#0A0A0B",
        surface: "#111113",
        "surface-2": "#17171A",
        border: {
          DEFAULT: "#1F1F23",
          accent: "#FF4500",
        },
        text: {
          primary: "#E8E8EA",
          secondary: "#8A8A92",
          dim: "#5A5A62",
        },
        data: {
          cyan: "#00D9FF",
          red: "#FF2D55",
          green: "#00FF88",
          amber: "#FFB800",
          orange: "#FF4500",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      fontSize: {
        "2xs": ["10px", "12px"],
      },
      letterSpacing: {
        caps: "0.08em",
      },
      borderRadius: {
        none: "0",
        sm: "2px",
        DEFAULT: "2px",
      },
      animation: {
        scanline: "scanline 8s linear infinite",
        "data-pulse": "data-pulse 200ms ease-out",
        "dot-pulse": "dot-pulse 1.6s ease-in-out infinite",
      },
      keyframes: {
        scanline: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        "data-pulse": {
          "0%": { color: "#00D9FF", opacity: "0.5" },
          "100%": { color: "#E8E8EA", opacity: "1" },
        },
        "dot-pulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
      },
      backgroundImage: {
        "grid-dots":
          "radial-gradient(circle at 1px 1px, #1F1F23 1px, transparent 0)",
      },
      backgroundSize: {
        grid: "24px 24px",
      },
    },
  },
  plugins: [],
};

export default config;
