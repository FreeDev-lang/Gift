import { defineConfig } from "vite";

// Relative base works for GitHub Project Pages (e.g. /repo-name/) when assets are resolved from index.html.
export default defineConfig({
  base: "./",
  build: {
    target: "es2020",
    sourcemap: false,
  },
});
