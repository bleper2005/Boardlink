// Builds the chess-site bridge as one self-contained script that the
// Rust side injects into supported sites.
import { defineConfig } from "vite";

export default defineConfig({
  publicDir: false,
  build: {
    target: "es2021",
    outDir: "dist-inject",
    emptyOutDir: true,
    lib: { entry: "src/inject/bridge.ts", formats: ["iife"], name: "BoardlinkBridge", fileName: () => "bridge.js" },
  },
});
