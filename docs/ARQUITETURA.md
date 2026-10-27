# Arquitetura

## Visão geral

```
┌──────────────────────────┐        HTTPS + JWT        ┌──────────────────────────┐
│ Aquário App (Expo / RN)  │ ────────────────────────▶ │ API do Aquário (Next.js) │
│  telas · cache · sessão  │ ◀──────────────────────── │  aquarioufpb.com/api     │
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
│   ├── _layout.tsx         # Providers globais e proteção de rotas por sessão
│   ├── login.tsx           # M01 — acessível só sem sessão
│   └── (tabs)/             # Área autenticada com abas
│       ├── index.tsx       # Início
│       ├── disciplinas.tsx # M02
│       ├── calendario.tsx  # M03
│       ├── explorar.tsx    # M04–M09
│       └── perfil.tsx      # Perfil / sair
├── components/
│   ├── ui/                 # Primitivos com tema e acessibilidade (Button, TextField, ...)
│   └── ...                 # Componentes compartilhados entre módulos
├── constants/theme.ts      # Tokens de cor, espaçamento, raio (claro/escuro)
├── hooks/                  # Hooks genéricos (tema, etc.)
├── lib/
│   ├── api/                # Cliente HTTP, erros, endpoints e services por recurso
│   ├── auth/               # Sessão (AuthProvider) e armazenamento seguro do token
│   ├── config/env.ts       # Variáveis de ambiente validadas
│   └── query/              # QueryClient, chaves e integração com rede/ciclo de vida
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

## Sessão e autenticação

- `POST /auth/login` → `{ token }` (JWT). O token é salvo no SecureStore e mantido em memória.
- Ao abrir o app, `AuthProvider` lê o token e chama `GET /auth/me`:
  - 401 → sessão descartada, volta ao login;
  - falha de rede → mantém a sessão (uso offline com dados em cache).
- Qualquer 401 em requisição autenticada encerra a sessão (`onUnauthorized`).
- `POST /auth/refresh` está disponível em `authService.refresh()` para renovação.
- **Credenciais do SIGAA nunca passam pelo app** — a sincronização é feita pelo fluxo seguro do
  backend.

## Offline

Base já pronta: `onlineManager` do React Query ligado ao NetInfo e `focusManager` ao `AppState`.
Próximo passo (M02/M03): persistir o cache de queries no AsyncStorage
(`@tanstack/query-async-storage-persister`) para horário e calendário abrirem sem internet.

## Acessibilidade

- Alvos de toque ≥ 44 px (`MinTouchTarget`).
- `accessibilityRole`/`accessibilityLabel` nos primitivos; títulos marcados como `header`.
- Mensagens de erro com `accessibilityLiveRegion` para leitores de tela.
- Tamanhos de fonte respeitam a fonte dinâmica do sistema (não desabilite `allowFontScaling`).
