import * as ImagePicker from "expo-image-picker";

import { FotoInvalidaError, escolherFoto } from "@/lib/perfil/foto";

jest.mock("expo-image-picker", () => ({ launchImageLibraryAsync: jest.fn() }));

const mocked = jest.mocked(ImagePicker.launchImageLibraryAsync);

function asset(overrides: Partial<ImagePicker.ImagePickerAsset> = {}) {
  return {
    canceled: false as const,
    assets: [
      {
        uri: "file:///foto.jpg",
        width: 800,
        height: 800,
        mimeType: "image/jpeg",
        fileName: "foto.jpg",
        fileSize: 1000,
        ...overrides,
      },
    ],
  };
}

describe("escolherFoto", () => {
  it("abre a galeria com corte quadrado e devolve a foto", async () => {
    mocked.mockResolvedValueOnce(asset());

    await expect(escolherFoto()).resolves.toEqual({
      uri: "file:///foto.jpg",
      mimeType: "image/jpeg",
      nome: "foto.jpg",
    });
    expect(mocked).toHaveBeenCalledWith(
      expect.objectContaining({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1] })
    );
  });

  it("devolve null se cancelar", async () => {
    mocked.mockResolvedValueOnce({ canceled: true, assets: null });
    await expect(escolherFoto()).resolves.toBeNull();
  });

  it("dá um nome padrão quando a galeria não informa", async () => {
    mocked.mockResolvedValueOnce(asset({ fileName: null, mimeType: "image/png" }));
    await expect(escolherFoto()).resolves.toMatchObject({ nome: "foto-perfil.png" });
  });

  it("recusa arquivos grandes ou de outro tipo", async () => {
    mocked.mockResolvedValueOnce(asset({ fileSize: 6 * 1024 * 1024 }));
    await expect(escolherFoto()).rejects.toThrow("no máximo 5 MB");

    mocked.mockResolvedValueOnce(asset({ mimeType: "image/heic" }));
    await expect(escolherFoto()).rejects.toBeInstanceOf(FotoInvalidaError);
  });
});
