import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// eslint-config-next 16 сам експортує flat config — FlatCompat більше не потрібен
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Міграції генерує payload migrate:create — не правимо їх руками
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "src/migrations/**"]),
]);

export default eslintConfig;
