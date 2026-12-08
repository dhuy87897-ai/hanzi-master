import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * Cau hinh Vitest: kiem thu don vi cho lop core (khong phu thuoc trinh duyet).
 *
 * - Alias "@/*" giong voi tsconfig.json.
 * - Moi truong "node": cac ham thuần (pinyin, tone, DTW, SM-2) khong can DOM.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    passWithNoTests: false,
  },
});
