import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F7F1E7",
        sand: "#EFE5D6",
        ink: "#132A22",
        forest: "#123C2E",
        moss: "#2E6B52",
        sage: "#8FB3A1",
        gold: "#E0A84C",
        coral: "#D97757",
      },
      boxShadow: {
        soft: "0 18px 50px -24px rgba(18, 60, 46, 0.28)",
        lift: "0 14px 34px -18px rgba(18, 60, 46, 0.42)",
        vault: "0 24px 60px -24px rgba(10, 26, 18, 0.65)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      keyframes: {
        orbit: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        counterOrbit: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(-360deg)" },
        },
        fadeSlide: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        orbit: "orbit 48s linear infinite",
        "counter-orbit": "counterOrbit 48s linear infinite",
        "fade-slide": "fadeSlide 240ms ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
