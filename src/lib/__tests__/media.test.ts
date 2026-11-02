import { resolveMediaUrl } from "@/lib/media";

describe("resolveMediaUrl", () => {
  const apiUrl = "https://www.aquarioufpb.com/api";

  it("prefixa caminhos relativos com a origem da API", () => {
    expect(resolveMediaUrl("/api/content-images/entidades/assets/ARIA.png", apiUrl)).toBe(
      "https://www.aquarioufpb.com/api/content-images/entidades/assets/ARIA.png"
    );
    expect(resolveMediaUrl("fotos/a.png", "http://192.168.0.10:3000/api")).toBe(
      "http://192.168.0.10:3000/fotos/a.png"
    );
  });

  it("mantém URLs absolutas e ignora vazios", () => {
    expect(resolveMediaUrl("https://blob.example.com/a.jpg", apiUrl)).toBe(
      "https://blob.example.com/a.jpg"
    );
    expect(resolveMediaUrl(null, apiUrl)).toBeNull();
    expect(resolveMediaUrl("", apiUrl)).toBeNull();
  });
});
