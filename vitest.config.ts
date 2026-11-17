import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import path from "path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    // load .env so the access-rule tests can reach Supabase
    env: loadEnv("test", process.cwd(), ""),
    // the access-rule tests talk to the real database, so give them time
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
