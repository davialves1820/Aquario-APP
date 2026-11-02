import { api } from "@/lib/api/api-client";
import { searchService } from "@/lib/api/services/search";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn() } }));

describe("searchService", () => {
  it("busca sem token, com o termo codificado e limite de 5 por categoria", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({ query: "ci 312", results: {} });
    const controller = new AbortController();

    await searchService.search("ci 312", controller.signal);

    expect(api.get).toHaveBeenCalledWith("/search?q=ci%20312&limit=5", {
      auth: false,
      signal: controller.signal,
    });
  });
});
