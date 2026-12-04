import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";

// Only use cloudflare plugin in development or when explicitly building for Workers
const isWorkersBuild = process.env.CF_WORKERS_BUILD === 'true';
const plugins = [react()];
if (isWorkersBuild) {
  plugins.push(cloudflare());
}

export default defineConfig({
  plugins,
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rolldownOptions: {
      external: [],
    },
  },
  server: {
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
});