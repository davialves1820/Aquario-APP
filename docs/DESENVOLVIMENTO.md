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

### Testando com dados sem usar a API de produção

Rode o backend do [aquario](https://github.com/aquario-ufpb/aquario) na sua máquina, com um
Postgres local preenchido com dados de exemplo, e aponte o app para ele. Nada passa pela produção.

#### 1. Subir o backend local

Pré-requisitos: Node.js e Docker.

```bash
git clone https://github.com/aquario-ufpb/aquario.git
cd aquario
npm install
cp .env.example .env        # o padrão já aponta para o Postgres do Docker
npm run setup               # submódulos de conteúdo + Postgres no Docker + migrations
npm run db:seed             # dados de exemplo
npm run dev -- -H 0.0.0.0   # API em http://<sua-maquina>:3000/api
```

O `-H 0.0.0.0` libera o acesso pela rede, para o emulador ou o celular alcançarem o servidor.

O modo de desenvolvimento do backend ajuda nos testes:

| Comportamento         | Detalhe                                                                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| E-mails falsos        | Com `RESEND_API_KEY` vazio nada é enviado; o conteúdo (links de verificação e de redefinição de senha) aparece no terminal do backend. |
| Contas já verificadas | O cadastro responde `verificado: true` e o app entra direto, sem a tela de verificação.                                                |
| Dados do seed         | Centros e cursos (CI, Ciência da Computação...), calendário acadêmico, entidades e guias. Não cria usuários: cadastre-se pelo app.     |
| Conta de admin        | Coloque seu e-mail em `MASTER_ADMIN_EMAILS` no `.env` do backend.                                                                      |

A documentação OpenAPI fica em `http://localhost:3000/api/openapi`.

#### 2. Apontar o app para o backend local

No `Aquario-APP`, crie o `.env.local`:

```bash
# emulador Android (10.0.2.2 = localhost da sua máquina)
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api

# aparelho físico na mesma rede Wi-Fi (veja o IP com `ipconfig` ou `ip addr`)
EXPO_PUBLIC_API_URL=http://192.168.0.10:3000/api
```

Reinicie o Metro limpando o cache, porque a variável é embutida no bundle:

```bash
npx expo start -c
```

O app aceita HTTP só em modo de desenvolvimento (`src/lib/config/env.ts`); em builds de release exige
HTTPS.

#### 3. Roteiro de teste do M01

1. **Cadastro:** crie uma conta com qualquer e-mail `@academico.ufpb.br`. Ele não precisa existir,
   porque nada é enviado.
2. **Sessão:** saia e entre de novo; feche e reabra o app para conferir que a sessão foi mantida.
3. **Rate limit:** erre a senha 6 vezes seguidas; deve aparecer "tente novamente em X segundos".
4. **Esqueci a senha:** o link de redefinição aparece no terminal do backend.
5. **Excluir conta:** enquanto `DELETE /usuarios/me` não existir no backend
   ([proposta](api/excluir-conta.md)), deve aparecer a opção de solicitar por e-mail.

#### Problemas comuns

- **O app não conecta:** confira se o aparelho está na mesma rede e se o firewall libera a porta 3000.
  No navegador do celular, `http://<ip>:3000/api/health` deve responder `{"status":"ok"}`.
- **Prefere não rodar o backend:** fluxos só de leitura (centros, cursos, entidades) funcionam com a
  API de produção. Não use a produção para cadastro, porque cria contas reais.
- **Pré-visualização web:** a API não envia cabeçalhos CORS para outras origens, então `npm run web`
  mostra as telas mas não carrega dados. Use o emulador ou o aparelho.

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
| `npm run sync:mapas`    | Regera `src/content/mapas.json` do aquario-mapas  |
| `npm run sync:guias`    | Regera `src/content/guias.json` do aquario-guias  |

### Atualizar os guias (M07)

Mesma ideia dos mapas: o site em produção lê os guias do submódulo
[`aquario-ufpb/aquario-guias`](https://github.com/aquario-ufpb/aquario-guias) (o `GET /guias` da API
tem só guias de exemplo e não é usado pela página). Quando o conteúdo mudar:

```bash
npm run sync:guias -- --source ../aquario-guias  # ou sem --source para clonar, ou --ref <commit>
```

O script avisa se algum `.md` aponta para uma imagem que não existe. Os testes em
`src/lib/guias/__tests__` conferem que os guias batem com o índice do site e que todo link interno
leva a uma página existente.

### Atualizar os mapas (M06)

Os mapas não vêm da API: são o conteúdo do repositório
[`aquario-ufpb/aquario-mapas`](https://github.com/aquario-ufpb/aquario-mapas), o mesmo submódulo do
site, empacotado no app como `src/content/mapas.json` (por isso funcionam offline). Quando o
aquario-mapas mudar:

```bash
npm run sync:mapas                               # clona a branch padrão
npm run sync:mapas -- --source ../aquario-mapas  # ou usa um clone local
npm run sync:mapas -- --ref <commit>             # ou fixa um commit
```

O commit de origem fica gravado em `source.commit` no JSON. Faça commit do arquivo gerado e rode os
testes: `src/lib/mapas/__tests__` confere a estrutura dos dados empacotados.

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
