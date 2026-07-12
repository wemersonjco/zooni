import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        zooni: {
          bg: "#0d1410",
          panel: "#151f18",
          gold: "#c9a24b",
          green: "#2f6b3a",
          red: "#7a2323",
        },
      },
      fontFamily: {
        display: ["Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
