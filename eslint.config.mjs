import nextConfig from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier";

const USE_CORE = "Use `core` from @/lib/api/core: it takes only the routes of the contract.";

const eslintConfig = [
  ...nextConfig,
  prettier,
  { rules: { "no-else-return": ["error", { allowElseIf: false }], "no-lonely-if": "error" } },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "**/*.test.{ts,tsx}",
      "src/test/**",
      "src/lib/api/core.ts",
      // The closed edition calls routes of its own, which the public contract does not have.
      "src/extension/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["**/client"], importNames: ["apiRequest"], message: USE_CORE },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "**/*.test.{ts,tsx}",
      "src/test/**",
      "src/lib/api/client.ts",
      // These three only talk to the routes of this app in src/app/api/auth, which take their addresses from the contract.
      "src/lib/api/auth.ts",
      "src/lib/auth/session.ts",
      "src/lib/auth/bff-server.ts",
    ],
    rules: { "no-restricted-globals": ["error", { name: "fetch", message: USE_CORE }] },
  },
];

export default eslintConfig;
