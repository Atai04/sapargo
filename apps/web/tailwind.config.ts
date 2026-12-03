import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#0F4C5C",
          "primary-dark": "#0A3642",
          "primary-light": "#1A6B80",
          accent: "#E36414",
          "accent-dark": "#C0500D",
          secondary: "#2D6A4F",
          "bg-light": "#F8FAFC",
          "bg-dark": "#0B132B",
        },
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
        arabic: ["Noto Sans Arabic", "Plus Jakarta Sans", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
