import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // cspell:ignore kelvorn
    allowedHosts: ['kelvorn.tail2a496f.ts.net'],
 },
});

