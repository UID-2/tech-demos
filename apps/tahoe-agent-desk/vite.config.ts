import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import path from "node:path"
import { defineConfig } from "vite"
import { liveModelPlugin } from "./server/live-plugin.ts"

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), liveModelPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
})
