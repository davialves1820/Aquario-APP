import { cloneElement, isValidElement } from "react";

/**
 * Mock mínimo do expo-router para testes de telas. Uso:
 * `jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);`
 */
export const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  dismissTo: jest.fn(),
};

export const mockSearchParams: { current: Record<string, string> } = { current: {} };

type LinkProps = { href: unknown; asChild?: boolean; children: React.ReactNode };

export const expoRouterMock = {
  router: mockRouter,
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockSearchParams.current,
  Link: ({ href, children }: LinkProps) =>
    isValidElement<{ onPress?: () => void }>(children)
      ? cloneElement(children, { onPress: () => mockRouter.push(href) })
      : children,
};
