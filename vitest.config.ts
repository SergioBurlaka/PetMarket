import { fileURLToPath } from "node:url";

import { configDefaults, defineConfig } from "vitest/config";

// Той самий аліас, що й у tsconfig.json: "@/*" → "src/*"
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    // next build кладе копію src/ (разом із *.test.ts) у .next/standalone — без цього тести йшли б двічі
    exclude: [...configDefaults.exclude, ".next/**"],
  },
});
