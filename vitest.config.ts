import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Той самий аліас, що й у tsconfig.json: "@/*" → "src/*"
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
