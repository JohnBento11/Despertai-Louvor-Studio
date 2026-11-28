import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        laranja: { 50: "#FFF7ED", 100: "#FFEDD5", 200: "#FED7AA", 400: "#FB923C", 500: "#F97316", 600: "#EA580C", 700: "#C2410C" },
        bege: { 50: "#FBF8F3", 100: "#F5EFE6", 200: "#E8DDCB" },
        grafite: { 400: "#9CA3AF", 500: "#6B7280", 700: "#374151", 900: "#1F2937" }
      }
    }
  },
  plugins: []
} satisfies Config;
