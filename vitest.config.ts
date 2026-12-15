import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

process.env.NEXT_PUBLIC_API_BASE_URL ??= "http://localhost";
process.env.NEXT_PUBLIC_WS_BASE_URL ??= "ws://localhost";
process.env.NEXT_PUBLIC_APP_URL ??= "http://localhost:3000";
process.env.NEXT_PUBLIC_ENABLE_QUERY_DEVTOOLS ??= "false";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    env: {
      NEXT_PUBLIC_API_BASE_URL: "http://localhost",
      NEXT_PUBLIC_WS_BASE_URL: "ws://localhost",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      NEXT_PUBLIC_ENABLE_QUERY_DEVTOOLS: "false",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
