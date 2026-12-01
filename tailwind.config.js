/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "PingFang SC",
          "Hiragino Sans GB",
          "Noto Sans SC",
          "system-ui",
          "sans-serif",
        ],
      },
      colors: {
        studio: "#f3f4f6",
        surface: "#ffffff",
        "surface-subtle": "#eaecf0",
        field: "#f7f8fa",
        line: "rgba(15, 23, 42, 0.07)",
        ink: "#18181b",
        muted: "#6b7280",
        accent: "#525760",
        "accent-hover": "#454a53",
      },
    },
  },
};
