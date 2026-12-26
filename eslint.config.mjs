import nextConfig from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier";

const eslintConfig = [
  { ignores: ["test-results/**", "playwright-report/**", "blob-report/**"] },
  ...nextConfig,
  prettier,
];

export default eslintConfig;
