import { fireEvent, render, screen } from "@testing-library/react-native";

import { SearchEntry } from "@/components/busca/search-entry";
import { mockRouter } from "@/test-utils/expo-router-mock";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);

describe("SearchEntry", () => {
  it("abre a busca global", async () => {
    await render(<SearchEntry />);

    await fireEvent.press(screen.getByRole("search", { name: "Buscar no Aquário" }));

    expect(mockRouter.push).toHaveBeenCalledWith("/busca");
  });
});
