import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

/**
 * Grava o `.ics` no cache do app e abre o menu de compartilhamento do sistema, de onde o
 * estudante escolhe a agenda (ou salva o arquivo para importar no Google Agenda pelo site).
 */
export async function compartilharIcs(conteudo: string, nomeArquivo = "minhas-disciplinas.ics") {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Compartilhamento indisponível neste aparelho.");
  }
  const arquivo = new File(Paths.cache, nomeArquivo);
  await arquivo.write(conteudo);
  await Sharing.shareAsync(arquivo.uri, {
    mimeType: "text/calendar",
    UTI: "com.apple.ical.ics",
    dialogTitle: "Exportar horário",
  });
}
