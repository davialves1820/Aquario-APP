import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";

/**
 * Renderiza com um QueryClient isolado e sem novas tentativas. `gcTime: 0` também nas mutações:
 * o timer padrão de 5 minutos mantém o processo do Jest vivo depois dos testes.
 */
export function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { gcTime: 0 } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
