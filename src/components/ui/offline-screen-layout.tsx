import { StyleSheet, View } from "react-native";

import { OfflineBanner } from "@/components/ui/offline-banner";
import { Spacing } from "@/constants/theme";
import { useIsOnline } from "@/hooks/use-is-online";
import { useTheme } from "@/hooks/use-theme";

/** Telas com cabeçalho que já têm o próprio aviso de falta de conexão. */
const ROTAS_COM_AVISO_PROPRIO = new Set(["busca", "grade/index"]);

export type OfflineScreenLayoutProps = {
  children: React.ReactNode;
  routeName: string;
  /** Só telas com cabeçalho nativo: nas outras o aviso ficaria sob a barra de status. */
  headerShown: boolean;
};

/** Envolve as telas do Stack com o aviso de falta de internet, logo abaixo do cabeçalho. */
export function OfflineScreenLayout({
  children,
  routeName,
  headerShown,
}: OfflineScreenLayoutProps) {
  const theme = useTheme();
  const isOnline = useIsOnline();
  const mostrar = !isOnline && headerShown && !ROTAS_COM_AVISO_PROPRIO.has(routeName);

  // A estrutura não muda ao cair ou voltar a rede, para a tela não perder o estado (ex.: formulário).
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {mostrar ? (
        <View style={styles.banner}>
          <OfflineBanner />
        </View>
      ) : null}
      <View style={styles.container}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  banner: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three },
});
