import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const rootDir = import.meta.dirname;
const hasAllPeeps = existsSync(
  path.resolve(rootDir, "public/images/peeps/all-peeps.png"),
);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(rootDir, "./src"),
    },
  },
  define: {
    __HAS_ALL_PEEPS__: JSON.stringify(hasAllPeeps),
  },
});
