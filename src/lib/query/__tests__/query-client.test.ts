import { onlineManager } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/api-error";
import { queryClient, setupQueryManagers } from "@/lib/query/query-client";
import { queryKeys } from "@/lib/query/query-keys";

jest.mock("@react-native-community/netinfo", () => ({
  addEventListener: jest.fn(() => jest.fn()),
}));

describe("queryClient", () => {
  const retry = queryClient.getDefaultOptions().queries?.retry as (
    failureCount: number,
    error: unknown
  ) => boolean;

  it("não repete erros 4xx", () => {
    expect(retry(0, new ApiError(404, {}))).toBe(false);
  });

  it("repete erros de rede/servidor até 2 vezes", () => {
    expect(retry(0, new ApiError(500, {}))).toBe(true);
    expect(retry(1, new Error("rede"))).toBe(true);
    expect(retry(2, new Error("rede"))).toBe(false);
  });

  it("sem rede, a mutação falha na hora em vez de ficar pausada", async () => {
    onlineManager.setOnline(false);
    const mutationFn = jest.fn().mockRejectedValue(new ApiError(0, {}));
    const mutation = queryClient.getMutationCache().build(queryClient, { mutationFn, gcTime: 0 });

    await expect(mutation.execute(undefined)).rejects.toBeInstanceOf(ApiError);

    expect(mutationFn).toHaveBeenCalledTimes(1);
    onlineManager.setOnline(true);
  });

  it("registra e remove os listeners de rede e ciclo de vida", () => {
    const cleanup = setupQueryManagers();
    expect(typeof cleanup).toBe("function");
    cleanup();
  });
});

describe("queryKeys", () => {
  it("gera chaves estáveis por recurso", () => {
    expect(queryKeys.entidade("aria")).toEqual(["entidades", "aria"]);
    expect(queryKeys.search("ci")).toEqual(["search", "ci"]);
  });
});
