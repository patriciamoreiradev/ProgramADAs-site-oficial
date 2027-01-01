/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          magenta: "#EC008C",
          "magenta-dark": "#C20072",
          pink: "#FF4DB2",
          blush: "#FFF5FA",
          plum: "#4B0E64",
          "plum-deep": "#2E0740",
          gold: "#F5A623",
          ink: "#23252D",
          muted: "#5C606E",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 45px -18px rgba(75, 14, 100, 0.16)",
        glow: "0 14px 35px -10px rgba(236, 0, 140, 0.35)",
      },
    },
  },
  plugins: [],
};
