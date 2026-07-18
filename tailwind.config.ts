import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Dark streetwear theme. Semantic names kept so every page restyles at once:
        ink: "#f2f2f2",     // primary text (light)
        ivory: "#050505",   // page ground (near-black)
        sand: "#141414",    // soft panels
        clay: "#8f8f8f",    // muted grey text
        copper: "#b46bff",  // electric accent
        antique: "#9a9a9a", // secondary grey
        blood: "#ff5f56",   // error / sale
        white: "#111111",   // card panels (overridden on purpose — use [#fff] for true white)
      },
      fontFamily: {
        display: ["'SF Mono'", "ui-monospace", "Menlo", "Consolas", "Monaco", "'Liberation Mono'", "monospace"],
        serifalt: ["'SF Mono'", "ui-monospace", "Menlo", "Consolas", "monospace"],
        body: ["'SF Mono'", "ui-monospace", "Menlo", "Consolas", "Monaco", "'Liberation Mono'", "monospace"],
      },
      letterSpacing: { widest2: "0.28em" },
    },
  },
  plugins: [],
};
export default config;
