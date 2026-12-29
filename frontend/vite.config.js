// Config ng Vite (development server at build).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Ang anumang /api request ay ipinapasa sa backend.
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
});
