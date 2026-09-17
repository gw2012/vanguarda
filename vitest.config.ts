import path from "path"

import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    css: true,
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "./coverage",
      // Cobertura focada nos caminhos criticos priorizados pelo QA.
      // Ver .claude/agent-memory/qa/testing-patterns.md para o plano de expansao.
      include: [
        "src/app/auth/actions.ts",
        "src/app/dashboard/actions.ts",
        "src/app/login/page.tsx",
        "src/app/signup/page.tsx",
        "src/lib/supabase/storage.ts",
        "src/lib/supabase/middleware.ts",
        "src/middleware.ts",
      ],
      exclude: ["src/components/ui/**"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
