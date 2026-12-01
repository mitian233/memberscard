/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#ffffff",
        "surface-subtle": "#f1f5f9",
        line: "#cbd5e1",
        ink: "#0f172a",
        muted: "#475569",
        accent: "#1d4ed8",
        "accent-hover": "#1e40af",
      },
    },
  },
};
