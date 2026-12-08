import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Bảng màu chủ đạo: nền giấy ấm + xanh ngọc (chủ đề "mực & giấy" cho người học chữ Hán)
        ink: {
          50: "#f6f7f9",
          100: "#eceff3",
          200: "#d4dae3",
          300: "#aab6c6",
          400: "#7789a1",
          500: "#566b85",
          600: "#43566e",
          700: "#37465a",
          800: "#2f3b4c",
          900: "#1d2532",
          950: "#111823",
        },
        brand: {
          50: "#eefdf7",
          100: "#d5f9ec",
          200: "#aef2dc",
          300: "#79e5c8",
          400: "#40d0af",
          500: "#1bb695",
          600: "#0d9279",
          700: "#0c7463",
          800: "#0d5b50",
          900: "#0e4b42",
          950: "#022c28",
        },
        // Màu chấm điểm phát âm
        score: {
          good: "#1bb695",  // xanh: đọc đúng
          fair: "#f0a915",  // vàng: gần đúng
          poor: "#e0474f",  // đỏ: sai
          miss: "#9aa5b1",  // xám: bỏ sót
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        hz: ["var(--font-hanzi)", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(17,24,35,.06), 0 8px 24px -12px rgba(17,24,35,.18)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseRing: {
          "0%": { transform: "scale(.85)", opacity: ".8" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
      },
      animation: {
        "fade-up": "fade-up .28s ease-out both",
        "pulse-ring": "pulseRing 1.4s ease-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
