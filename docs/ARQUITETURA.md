# Arquitetura

## Visão geral

```
┌──────────────────────────┐        HTTPS + JWT        ┌──────────────────────────┐
│ Aquário App (Expo / RN)  │ ────────────────────────▶ │ API do Aquário (Next.js) │
│  telas · cache · sessão  │ ◀──────────────────────── │ www.aquarioufpb.com/api  │
└──────────────────────────┘          JSON             └──────────────────────────┘
          │                                                      │
   Keystore (token)                                  Neon (Postgres) · SIGAA (conector)
   AsyncStorage (cache offline)
```

O app **não tem backend próprio**: consome a API REST já existente (contrato OpenAPI em
`/api/openapi`). Evoluções necessárias (token de push, paginação, versionamento) são feitas por
PR no repositório `aquario-ufpb/aquario` (E4 do TAP).

## Estrutura de pastas

```
src/
├── app/                    # Rotas (Expo Router) — cada arquivo é uma tela
│   ├── _layout.tsx         # Providers globais e proteção de rotas (onboarding/sessão)
│   ├── onboarding.tsx      # M01 — só no primeiro acesso
│   ├── excluir-conta.tsx   # M01 — modal, só com sessão
│   ├── (auth)/             # M01 — acessível só sem sessão
│   │   ├── index.tsx       # Redireciona para /login (destino do guard)
│   │   ├── login.tsx
│   │   ├── cadastro.tsx
│   │   ├── esqueci-senha.tsx
│   │   └── verificar-email.tsx
│   └── (tabs)/             # Área autenticada com abas
│       ├── index.tsx       # Início
│       ├── disciplinas.tsx # M02
│       ├── calendario.tsx  # M03
│       ├── explorar.tsx    # M04–M09
│       └── perfil.tsx      # Perfil / sair
├── components/
│   ├── ui/                 # Primitivos com tema e acessibilidade (Button, TextField, ...)
│   └── ...                 # Componentes compartilhados entre módulos
├── constants/              # Tokens de tema (claro/escuro) e constantes do app
├── test-utils/             # Helpers de teste (mock do expo-router, QueryClient, JWT)
├── hooks/                  # Hooks genéricos (tema, etc.)
├── lib/
│   ├── api/                # Cliente HTTP, erros, endpoints e services por recurso
│   ├── auth/               # Sessão (AuthProvider) e armazenamento seguro do token
│   ├── config/env.ts       # Variáveis de ambiente validadas
│   ├── onboarding/         # Controle de primeiro acesso (AsyncStorage)
│   ├── query/              # QueryClient, chaves e integração com rede/ciclo de vida
│   └── validation/         # Schemas zod dos formulários (espelham o backend)
└── types/                  # Tipos das respostas da API
```

Ao implementar um módulo, siga o caminho:

1. **Tipos** da resposta em `src/types/`.
2. **Service** em `src/lib/api/services/<recurso>.ts` usando `api.get/post/...` e `ENDPOINTS`.
3. **Hook** com React Query (`useQuery`/`useMutation`) usando `queryKeys`.
4. **Tela** em `src/app/` e componentes em `src/components/<modulo>/`.
5. **Testes** do service/hook/componentes em `__tests__/`.

## Decisões

| Decisão                         | Motivo                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| Expo + React Native, TypeScript | Mesma linguagem do web; builds na nuvem (EAS) sem Android Studio; OTA updates.       |
| Expo Router                     | Rotas por arquivo, deep links (`aquario://`) e rotas protegidas (`Stack.Protected`). |
| TanStack Query                  | Mesma lib do web; cache, retry e estado de rede prontos — base para o modo offline.  |
| `fetch` + `ApiError`            | Sem dependências extras; erros no mesmo formato `{ message, code }` da API.          |
| `expo-secure-store`             | Token no Keystore do Android (requisito de segurança do TAP).                        |
| StyleSheet + tokens de tema     | Sem lib de UI pesada, foco em desempenho (O2); tema claro/escuro automático.         |

## Navegação e guards

`src/app/_layout.tsx` usa `Stack.Protected` em três grupos, avaliados nesta ordem:

1. **Onboarding pendente** → `onboarding` (primeiro acesso; flag `aquario.onboarding.v1` no AsyncStorage).
2. **Com sessão** → `(tabs)` e `excluir-conta`.
3. **Sem sessão** → `(auth)` (login, cadastro, esqueci-senha, verificar-email).

Quando um guard bloqueia a rota atual, o Expo Router redireciona para o grupo permitido. Por isso
`(auth)/index.tsx` existe: ele leva ao `/login`.

## Sessão e autenticação

- `POST /auth/login` → `{ token }` (JWT, validade padrão de 7 dias). O token é salvo no SecureStore e mantido em memória.
- Ao abrir o app, `AuthProvider` lê o token e chama `GET /auth/me`:
  - 401 → sessão descartada, volta ao login;
  - falha de rede → mantém a sessão (uso offline com dados em cache).
- Qualquer 401 em requisição autenticada encerra a sessão (`onUnauthorized`).
- **Renovação:** ao restaurar a sessão e sempre que o app volta ao primeiro plano, se faltar menos
  de 24 h para o JWT expirar, chama `POST /auth/refresh` (`src/lib/auth/jwt.ts` lê o `exp` sem
  validar a assinatura).
- **Cadastro:** `POST /auth/register` exige e-mail `*.ufpb.br`, senha de 8 caracteres ou mais,
  centro e curso (`GET /centros`, `GET /centros/[id]/cursos`). Se o backend não verificar
  automaticamente, o app vai para `verificar-email`.
- **E-mail não verificado:** o login retorna `EMAIL_NOT_VERIFIED` → tela de verificação com
  reenvio (`POST /auth/solicitar-reenvio-verificacao`).
- **Recuperar senha:** `POST /auth/esqueci-senha`; o link do e-mail abre o site, onde a nova senha
  é definida.
- **Rate limit:** respostas 429 trazem `Retry-After`; `ApiError.retryAfter` e `getErrorMessage`
  mostram o tempo de espera.
- **Exclusão de conta:** `DELETE /usuarios/me`, que ainda não existe no backend
  ([proposta E4](api/excluir-conta.md)). Se a API responder 403, 404 ou 405, o app oferece a
  solicitação por e-mail.
- **Credenciais do SIGAA nunca passam pelo app** — a sincronização é feita pelo fluxo seguro do
  backend.

## URL da API

Use `https://www.aquarioufpb.com/api`. O host sem `www` responde com redirect 307, e o `fetch`
descarta o `Authorization` em redirects entre hosts diferentes, o que quebraria as rotas autenticadas.
A API não envia cabeçalhos CORS, então a pré-visualização web (`npm run web`) mostra as telas mas
não consegue chamar a API. Para testar fluxos com dados, use Android.

## Offline

Base já pronta: `onlineManager` do React Query ligado ao NetInfo e `focusManager` ao `AppState`.
O cache de queries é persistido no AsyncStorage (`src/lib/query/persister.ts`, via
`PersistQueryClientProvider`) por até 7 dias, então o horário abre sem internet. Só queries cuja chave
começa com `usuarios` são gravadas no disco (dados pessoais; o AsyncStorage não é criptografado), e o
cache em disco é apagado no logout. A oferta de salas do SACI (chave `saci`, pública) também é
persistida, para a sala aparecer offline, e o calendário acadêmico (chave `calendario-academico`, público) também, para abrir sem internet; `useSalas` a cruza com as disciplinas (`src/lib/schedule/salas.ts`). `useMinhasDisciplinas` expõe `isOffline` e `lastUpdated` para a UI.

## Acessibilidade

- Alvos de toque ≥ 44 px (`MinTouchTarget`).
- `accessibilityRole`/`accessibilityLabel` nos primitivos; títulos marcados como `header`.
- Mensagens de erro com `accessibilityLiveRegion` para leitores de tela.
- Tamanhos de fonte respeitam a fonte dinâmica do sistema (não desabilite `allowFontScaling`).

## Lembretes do calendário (M03)

Os lembretes são notificações **locais** agendadas com `expo-notifications` (gatilho `DATE`), então
o sistema as dispara com o app fechado, sem servidor de push. O identificador é
`calendario-<id do evento>`: reagendar substitui o anterior e cancelar é idempotente. A lista de
lembretes ativos vem do próprio agendador (`getAllScheduledNotificationsAsync`), sem estado
duplicado. O horário é 8h local, no dia ou 1/3 dias antes do início; horários passados ficam
indisponíveis. Em `src/lib/notifications/reminders.ts`.
