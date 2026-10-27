import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { useAuth } from "@/lib/auth/auth-provider";

export default function HomeScreen() {
  const { usuario } = useAuth();
  const primeiroNome = usuario?.nome.split(" ")[0];

  return (
    <Screen>
      <ThemedText type="title">{primeiroNome ? `Olá, ${primeiroNome}!` : "Olá!"}</ThemedText>
      <ThemedText themeColor="textSecondary">
        Sua próxima aula, avisos e atalhos aparecerão aqui.
      </ThemedText>
    </Screen>
  );
}
