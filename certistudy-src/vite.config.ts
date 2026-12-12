import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// En desarrollo Vite corre dentro del servidor Express (server/index.js).
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
