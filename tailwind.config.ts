import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F6F3EC",
        parchment: "#FBF9F4",
        stone: "#ECE7DC",
        ink: "#141311",
        graphite: "#55514A",
        rule: "#D5CEC0",
        vermilion: "#D9381E",
        proof: "#136F4B",
        cobalt: "#1D4ED8",
        slatecode: "#15161A",
      },
      fontFamily: {
        sans: ["var(--font-ibm-plex-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-ibm-plex-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
