import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/leaf-or-lunch/",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "../docs",
    emptyOutDir: true,
    rollupOptions: {
      input: { tool: resolve(__dirname, "index.html"), deck: resolve(__dirname, "deck.html") },
    },
  },
});
