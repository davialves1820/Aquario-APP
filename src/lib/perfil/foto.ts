import * as ImagePicker from "expo-image-picker";

import type { FotoSelecionada } from "@/lib/api/services/perfil";

/** Limites do backend (`/upload/photo`): até 5 MB, JPEG, PNG, WebP ou GIF. */
export const TAMANHO_MAXIMO_FOTO = 5 * 1024 * 1024;
const TIPOS_ACEITOS = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];

export class FotoInvalidaError extends Error {}

/**
 * Abre o seletor de fotos do sistema (sem pedir permissão de armazenamento) com corte quadrado.
 * Devolve `null` se a pessoa cancelar; lança `FotoInvalidaError` se o arquivo não for aceito.
 */
export async function escolherFoto(
  opcoes: { aspecto?: [number, number]; nomePadrao?: string } = {}
): Promise<FotoSelecionada | null> {
  const { aspecto = [1, 1], nomePadrao = "foto-perfil" } = opcoes;
  const resultado = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: aspecto,
    quality: 0.8,
  });
  if (resultado.canceled) {
    return null;
  }
  const [asset] = resultado.assets;
  if (!asset) {
    return null;
  }
  const mimeType = asset.mimeType ?? "image/jpeg";
  if (!TIPOS_ACEITOS.includes(mimeType)) {
    throw new FotoInvalidaError("Use uma imagem JPEG, PNG, WebP ou GIF.");
  }
  if (asset.fileSize !== undefined && asset.fileSize > TAMANHO_MAXIMO_FOTO) {
    throw new FotoInvalidaError("A foto precisa ter no máximo 5 MB.");
  }
  const extensao = mimeType.split("/")[1] ?? "jpg";
  return { uri: asset.uri, mimeType, nome: asset.fileName ?? `${nomePadrao}.${extensao}` };
}
