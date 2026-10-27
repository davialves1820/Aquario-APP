// Mocks globais de módulos nativos usados nos testes.
jest.mock("expo-secure-store", () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    setItemAsync: jest.fn((key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((key: string) => {
      store.delete(key);
      return Promise.resolve();
    }),
  };
});

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

// Ícones carregam fontes nativas; nos testes basta um componente vazio.
jest.mock("@expo/vector-icons/MaterialIcons", () => {
  const MaterialIcons = () => null;
  return { __esModule: true, default: MaterialIcons };
});
