import { defineConfig } from "vite";

export default defineConfig({
  clearScreen: false,
  server: { port: 5280, strictPort: true, host: process.env.TAURI_DEV_HOST || false },
  build: { target: "es2021", outDir: "dist" },
});
