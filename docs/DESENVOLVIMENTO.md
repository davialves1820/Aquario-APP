# Guia de desenvolvimento

## Pré-requisitos

- **Node.js 22** (veja `.nvmrc`; com nvm: `nvm use`) e npm.
- Um destes para rodar o app:
  - **Expo Go** no celular Android (mais rápido para começar);
  - **Emulador Android** (Android Studio › Device Manager), API 26+ (Android 8+);
  - **Development build** (`eas build --profile development`) quando houver módulos nativos
    fora do Expo Go (ex.: notificações push no M10).

## Instalação

```bash
npm install
cp .env.example .env.local
npm start
```

No terminal do Metro: `a` abre no Android, `r` recarrega, `j` abre o debugger.
Para testar no celular via Expo Go, escaneie o QR code (mesma rede Wi-Fi, ou `npx expo start --tunnel`).

## Variáveis de ambiente

| Variável              | Padrão                            | Descrição                  |
| --------------------- | --------------------------------- | -------------------------- |
| `EXPO_PUBLIC_API_URL` | `https://www.aquarioufpb.com/api` | URL base da API do Aquário |

- Fora do modo de desenvolvimento a URL **precisa** ser HTTPS (`src/lib/config/env.ts`).
- Tudo com prefixo `EXPO_PUBLIC_` é embutido no app e, portanto, público.
- Nos builds do EAS as variáveis ficam em `eas.json` (por perfil).

### Usando o backend local

Rode o [aquario](https://github.com/aquario-ufpb/aquario) com `npm run dev` e aponte o app para ele:

```bash
# emulador Android (10.0.2.2 = localhost da sua máquina)
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api
# aparelho físico na mesma rede
EXPO_PUBLIC_API_URL=http://<ip-da-sua-maquina>:3000/api
```

A documentação OpenAPI da API fica em `/api/openapi` do backend.

## Scripts

| Script                  | O que faz                                         |
| ----------------------- | ------------------------------------------------- |
| `npm start`             | Servidor de desenvolvimento (Metro)               |
| `npm run android`       | Metro + abre no Android                           |
| `npm run lint`          | ESLint                                            |
| `npm run format`        | Formata com Prettier                              |
| `npm run type-check`    | Verificação de tipos (`tsc --noEmit`)             |
| `npm run check-all`     | lint + formatação + tipos (o mesmo do CI)         |
| `npm test`              | Testes unitários (Jest)                           |
| `npm run test:coverage` | Testes com relatório e mínimo de 70% de cobertura |
| `npm run doctor`        | `expo-doctor`: valida dependências e configuração |

Para adicionar dependências use **`npx expo install <pacote>`** — ele escolhe a versão
compatível com o SDK do Expo.

## Testes

- Jest com preset `jest-expo` e `@testing-library/react-native`.
- Arquivos em `__tests__/` ao lado do código (`*.test.ts(x)`).
- Mocks globais de módulos nativos em `jest.setup.ts`.
- A cobertura considera `src/` exceto rotas (`src/app/`) e tipos; meta global de 70% (O4 do TAP).
- A partir da v14 do Testing Library, `render`, `renderHook` e `fireEvent` são assíncronos — use `await`.

## CI/CD

- **`.github/workflows/ci.yml`** — em todo PR e push em `main`/`develop`: formatação, ESLint,
  tipos, testes com cobertura, `expo-doctor` e bundle Android de verificação.
- **`.github/workflows/eas-build.yml`** — disparo manual (Actions › EAS Build) para gerar builds
  `development`, `preview` (APK interno) ou `production` (AAB, opcionalmente enviado ao Teste
  interno da Play Store).

### Configuração inicial do EAS (uma vez, por um mantenedor)

```bash
npx eas-cli@latest login
npx eas-cli@latest init          # cria o projeto no Expo e grava o projectId no app.json
npx eas-cli@latest credentials   # keystore Android gerenciada pelo EAS
```

Depois crie um token em expo.dev › Account settings › Access tokens e salve como secret
`EXPO_TOKEN` no repositório (Settings › Secrets and variables › Actions).
Para o `eas submit` é preciso a chave da conta de serviço da Google Play configurada no EAS
(nunca commitada).

## Problemas comuns

- **App não conecta na API local** — use `10.0.2.2` no emulador ou o IP da máquina no aparelho; o
  firewall precisa liberar a porta 3000.
- **Versões incompatíveis após instalar algo** — `npx expo install --fix`.
- **Cache estranho do Metro** — `npx expo start -c`.
