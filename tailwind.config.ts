import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./styles/**/*.css"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#111",
          subtle: "#1f1f1f"
        }
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,0.06), 0 8px 24px -12px rgba(0,0,0,0.2)"
      },
      borderRadius: {
        xl: "1rem",
        '2xl': "1.25rem"
      }
    }
  },
  plugins: []
} satisfies Config;