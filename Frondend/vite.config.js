import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import localizedUi from "./localized-ui-plugin.js";

export default defineConfig({
  plugins: [react({ babel: { plugins: [localizedUi] } })],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": process.env.API_PROXY_TARGET || "http://127.0.0.1:4100",
      // Images importées depuis l’administration, servies par le Backend.
      "/uploads": process.env.API_PROXY_TARGET || "http://127.0.0.1:4100",
    },
  },
  preview: { port: 4173 },
});
