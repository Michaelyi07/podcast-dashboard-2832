import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// local dependencies only — no external CDN may appear in the build output
// (AC3 gate: grep -RInE 'https?://|cdn\.|unpkg|jsdelivr' dist/ must be empty)
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
