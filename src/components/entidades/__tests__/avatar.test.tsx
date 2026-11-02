import { render, screen } from "@testing-library/react-native";

import { Avatar } from "@/components/entidades/avatar";

jest.mock("expo-image", () => ({
  // Simula uma imagem que falha ao carregar.
  Image: function FailingImage({ onError }: { onError: () => void }) {
    require("react").useEffect(() => onError(), [onError]);
    return null;
  },
}));

const hidden = { includeHiddenElements: true };

describe("Avatar", () => {
  it("mostra as iniciais sem imagem", async () => {
    await render(<Avatar uri={null} nome="Liga de Inteligência" />);

    expect(screen.getByText("LD", hidden)).toBeTruthy();
  });

  it("troca para as iniciais quando a imagem falha", async () => {
    await render(<Avatar uri="/api/x.png" nome="ARIA" />);

    expect(await screen.findByText("A", hidden)).toBeTruthy();
  });
});
