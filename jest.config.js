/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  testPathIgnorePatterns: ["/node_modules/", "/.expo/"],
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/types/**",
    "!src/**/__tests__/**",
    // Telas e layouts são cobertos por testes de componentes/E2E conforme os módulos forem entregues.
    "!src/app/**",
  ],
  // Meta O4 do TAP: cobertura de testes automatizados >= 70%.
  coverageThreshold: {
    global: { statements: 70, branches: 70, functions: 70, lines: 70 },
  },
};
