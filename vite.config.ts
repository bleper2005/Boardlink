import { defineConfig } from "vite";

export default defineConfig({
  clearScreen: false,
  server: {
    port: 5280,
    strictPort: true,
    host: process.env.TAURI_DEV_HOST || false,
    // Watching the native build folders locks them and breaks Android packaging.
    watch: { ignored: ["**/src-tauri/**", "**/dist/**", "**/dist-inject/**"] },
  },
  build: { target: "es2021", outDir: "dist" },
});
