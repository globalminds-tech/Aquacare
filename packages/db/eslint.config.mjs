import { defineConfig, globalIgnores } from "eslint/config";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextTs,
  globalIgnores(["node_modules/**", "src/generated/**"]),
]);

export default eslintConfig;
