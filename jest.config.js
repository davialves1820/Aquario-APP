/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  // Mesmos aliases do tsconfig.json (a ordem importa: o mais específico primeiro).
  moduleNameMapper: {
    "^@/assets/(.*)$": "<rootDir>/assets/$1",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  testPathIgnorePatterns: ["/node_modules/", "/.expo/"],
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/types/**",
    "!src/test-utils/**",
    "!src/**/__tests__/**",
    // Telas e layouts são cobertos por testes de componentes/E2E conforme os módulos forem entregues.
    "!src/app/**",
  ],
  // Meta O4 do TAP: cobertura de testes automatizados >= 70%.
  coverageThreshold: {
    global: { statements: 70, branches: 70, functions: 70, lines: 70 },
  },
};
