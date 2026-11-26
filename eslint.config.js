// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const prettierConfig = require("eslint-config-prettier");
const unicorn = require("eslint-plugin-unicorn").default;

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ["dist/*", ".expo/*", "coverage/*", "android/*", "ios/*", "expo-env.d.ts"],
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "all",
          argsIgnorePattern: "^_",
          caughtErrors: "all",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
    },
  },
  {
    // `jest.mock` exige `require` dentro da factory.
    files: ["**/__tests__/**", "jest.setup.ts"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    // Núcleo copiado do site do Aquário: mantém o estilo de origem para facilitar a sincronização.
    files: ["src/lib/planejador/**"],
    rules: { "@typescript-eslint/array-type": "off" },
  },
  {
    plugins: { unicorn },
    rules: {
      "prefer-const": "error",
      "no-var": "error",
      eqeqeq: ["error", "always"],
      curly: ["error", "all"],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "no-throw-literal": "error",
      "require-await": "error",
      // Arquivos em kebab-case, como no repositório web. Rotas do Expo Router
      // usam nomes especiais (_layout, +not-found, (grupo), [param]).
      "unicorn/filename-case": [
        "error",
        { case: "kebabCase", ignore: [/^_layout\.tsx$/, /^\+.*\.tsx$/, /^\[.*\]\.tsx$/] },
      ],
    },
  },
]);
