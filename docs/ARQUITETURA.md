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
│   ├── grade/              # M04 — aberto pela aba Explorar
│   │   ├── index.tsx       # Grade por período, busca, filtro e progresso
│   │   └── [codigo].tsx    # Detalhe, pré-requisitos e marcação
│   ├── entidades/          # M05 — lista e perfil (deep link aquario://entidades/<slug>)
│   ├── projetos/[slug].tsx # M05 — detalhe do projeto
│   ├── mapas/index.tsx     # M06 — plantas, busca e sala (?sala=CI 106 ou ?room=<id>)
│   ├── guias/              # M07 — lista e [...partes] (mesmas URLs do site: guia/seção/subseção)
│   ├── vagas/              # M08 — lista e [id] (deep link aquario://vagas/<id>)
│   ├── busca.tsx           # M09 — busca global (aberta pelo Início e pelo Explorar)
│   └── notificacoes.tsx    # M10 — preferências de push (aberta pelo Perfil)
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
A grade curricular (chave `curriculos`, pública) também é persistida. Do snapshot do SIGAA
(`usuarios/me/academico`) o service guarda só o código do currículo e o par código/status de cada
componente: notas e identidade não chegam ao cache.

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

## Grade curricular (M04)

- **Dados:** `GET /curriculos/grade?cursoId=` (pública) traz a grade ativa do curso do usuário com
  `preRequisitos` e `equivalencias` como códigos do mesmo currículo. As dependências ("desbloqueia")
  são calculadas a partir da própria grade; `GET /disciplinas/[codigo]/relacoes` não é usado porque
  junta todos os currículos.
- **Status** (`src/lib/curriculo/status.ts`), com a mesma precedência da página web de grades
  (`curriculumStatus`/`combineAcademicDisplay`): status do SIGAA conhecido (inclusive pendente)
  vence; `unknown` preserva a marcação manual; concluída manual (`GET /usuarios/me/disciplinas`)
  vence cursando manual (disciplinas do semestre ativo, mesma query do M02). Códigos são comparados
  normalizados. Falha ao buscar marcações ou SIGAA não bloqueia a grade.
- **Estados exibidos:** concluída, cursando, disponível (pendente com todos os pré-requisitos
  concluídos) e bloqueada. Pré-requisito cursando ou fora da grade não conta como atendido. Os
  pré-requisitos são uma lista simples (todos obrigatórios), como na API da grade.
- **Marcação:** `POST /usuarios/me/disciplinas/marcar` com `expectedCursoId` e
  `expectedCurriculoId`, para o backend recusar se o curso mudou. A atualização é otimista: as
  mutações pendentes (`useMutationState`, chave `marcar-disciplina`) são aplicadas sobre as
  marcações manuais antes do cálculo, então nada falso entra no cache do M02 e a precedência do
  SIGAA continua valendo. O `onSuccess` aguarda o refetch, evitando que o status pisque.

## Entidades e projetos (M05)

- **Dados (públicos, sem token):** `GET /entidades` (lista), `GET /entidades/slug/[slug]` (perfil com
  membros; o backend já remove e-mail e hash de senha), `GET /projetos?entidadeId=&limit=100`
  (projetos publicados da entidade; 100 é o máximo da API) e `GET /projetos/[slug]`.
- **Imagens:** logos chegam com caminho relativo (`/api/content-images/...`) e são resolvidos contra
  a origem de `env.apiUrl` (`src/lib/media.ts`). `expo-image` com `cachePolicy="memory-disk"`; o
  `Avatar` mostra as iniciais quando não há imagem ou ela falha.
- **Lista:** `FlatList` (virtualizada) com busca sem acento por nome/subtítulo/slug e filtro pelos
  tipos presentes. Busca e filtros são feitos no aparelho: a API devolve as entidades de uma vez.
- **Membros:** atuais (sem `endedAt` ou com fim no futuro) e ex-membros; quem tem vários vínculos
  aparece uma vez.
- **Links externos:** só `http(s)` e `mailto:` válidos são abertos (`safeUrl`), já que
  `Linking.openURL` aceita qualquer esquema vindo da API.
- **Texto do projeto:** `textContent` é Markdown simples; `parseMarkdown` (`src/lib/text`) trata
  títulos, listas, parágrafos e negrito, e transforma links/imagens em texto.
- **Deep link:** `aquario://entidades/<slug>` e `aquario://projetos/<slug>` abrem pelas rotas do Expo
  Router. As rotas ficam na área autenticada, como o resto do app; sem sessão, o guard leva ao login.
- **Cache:** entidades e projetos não vão para o disco (os perfis trazem dados de outras pessoas e a
  issue não pede uso offline).

## Mapas do CI (M06)

- **Fonte:** o repositório `aquario-ufpb/aquario-mapas` (submódulo do site), não a API. O script
  `scripts/sync-mapas.mjs` carrega os `.ts` dele (só `import type` e `export const`) com
  `--experimental-strip-types`, mescla planta e metadados de cada andar como o
  `loadFloorData`/`LocalFileMapasProvider` do site e grava `src/content/mapas.json` (≈ 77 KB, com o
  commit de origem). O JSON é importado no bundle: os mapas abrem sem internet e sem requisição.
  Fotos dos professores (19 MB) ficam de fora.
- **Desenho:** cada forma é um `View` posicionado em pixels da planta × escala de ajuste à tela
  (`FloorPlan`), sem dependência de SVG. Corredores e escadas não são selecionáveis; só a maior
  forma de cada sala tem rótulo e entra no leitor de tela.
- **Zoom:** `Zoomable` usa a API de hooks do Gesture Handler 3 (`usePinchGesture`,
  `usePanGesture`, `useTapGesture`, `useSimultaneousGestures`; o builder `Gesture.*` está
  deprecated) com shared values do Reanimated via `.get()`/`.set()` (exigência da regra do React
  Compiler). Pinça mantém fixo o ponto entre os dedos, arrasto respeita as bordas, toque duplo
  volta ao tamanho original. A matemática fica em `src/lib/mapas/viewport.ts`, testada à parte.
- **Busca** (`searchRooms`): nome da sala (ignorando espaços/hífens/acentos, exato primeiro),
  descrição, professores e laboratórios. Escolher um resultado troca prédio/andar, seleciona e
  centraliza a sala (`focusOn`).
- **Integração com o M02:** "Ver no mapa" no card de próxima aula e nas aulas da grade semanal abre
  `/mapas?sala=<sala do SACI>`. `findRoomByName` casa `CI 106` exato e completa o bloco omitido
  (`T 07` → `CI T07`); salas fora do mapa (ex.: `LIEPE 04`) abrem com a busca preenchida e um aviso.

## Guias (M07)

- **Fonte:** a página `/guias` do site em produção lê o submódulo `aquario-ufpb/aquario-guias`
  (provider local); `GET /guias` da API devolve só 3 guias de exemplo que o site não mostra. Para o
  app exibir o mesmo conteúdo, `scripts/sync-guias.mjs` lê o repositório com as regras do
  `local-file-guias-provider.ts` (pasta raiz = guia; `.md` ou pasta = seção; `.md` na pasta =
  subseção; prefixo `N - ` ordena e sai do título; mesmos slugs) e grava `src/content/guias.json`
  (≈ 52 KB). O texto abre sem internet.
- **Imagens e anexos:** caminhos relativos (`./assets/x.png`) são resolvidos pelo arquivo real e
  trocados por `/api/content-images/<pastas em slug>/<arquivo>`, a rota do site que serve o conteúdo
  dos submódulos. No app, `expo-image` guarda as imagens em disco depois da primeira abertura.
- **Markdown:** `src/lib/text/markdown.ts` (também usado nos projetos do M05) cobre o que os guias
  usam: títulos com nível, listas com marcador e numeradas, negrito, links e imagens. Não há
  tabelas, código nem HTML no conteúdo, então não foi preciso uma biblioteca de Markdown.
  `MarkdownText` usa `ThemedText` (tema claro/escuro e fonte dinâmica); imagens ajustam a proporção
  ao carregar e abrem em tela cheia no toque.
- **Links** (`resolveLink`/`openLink`): páginas do site que o app tem (`/guias/...`, `/entidades`,
  `/entidade/<slug>`, `/mapas`, `/grades-curriculares`) abrem a tela do app; outros `http(s)` abrem
  com `expo-web-browser`; `mailto:` abre o e-mail; demais esquemas são ignorados.
- **Rotas:** `/guias` destaca o guia do curso do usuário (slug do nome do curso = slug da pasta) e
  `/guias/[...partes]` mostra o índice (1 parte) ou a página (2–3 partes), com próxima/anterior.
  Deep link `aquario://guias/<guia>/<seção>`. Links quebrados mostram aviso e voltam à lista.

## Vagas (M08)

- **Dados (públicos):** a página `/vagas` do site usa `GET /vagas`, que já devolve só vagas ativas
  (`dataFinalizacao >= agora`), ordenadas por criação e **sem paginação**; `GET /vagas/[id]` devolve
  também `expirada`. Não foi preciso mudança na API (E4).
- **Filtros** (`src/lib/vagas/vagas.ts`): tipo de vaga e categoria da entidade, com o mesmo
  mapeamento do site (`ENTIDADE_TIPO_MAP`: laboratórios, grupos, ligas, UFPB, externo). Feitos no
  aparelho sobre a lista completa; a lista também descarta vagas vencidas que estejam no cache.
- **Detalhe:** prazo em dias de calendário, inscrição só para `http(s)` e só com a vaga aberta
  (abre com `expo-web-browser`), atalho para o perfil da entidade (M05), descrição em Markdown.
  Vaga encerrada aberta por link mostra "Inscrições encerradas" como alerta, sem botão de inscrição.
- **Compartilhar:** `Share` do React Native com título, entidade e o link do site
  (`https://www.aquarioufpb.com/vagas/<id>`), que funciona para quem não tem o app; no app,
  `resolveLink` leva `/vagas` e `/vagas/<id>` para as telas nativas (deep link
  `aquario://vagas/<id>`).

## Busca global (M09)

- **Duas fontes** (`src/lib/busca/busca.ts`, `useBusca`):
  - **Aparelho**, a cada tecla a partir de 2 caracteres: páginas dos guias empacotados (M07) e salas
    dos mapas (M06). Funcionam offline e respondem na hora.
  - **API** `GET /search?q=&limit=5`, a partir de 3 caracteres (abaixo disso a API responde vazio),
    com debounce de 300 ms, cancelamento da requisição anterior (`signal`) e `keepPreviousData` para
    a lista não piscar enquanto o usuário digita.
- **Categorias da API usadas:** páginas (via `resolveLink`: telas do app ou navegador), entidades,
  projetos, vagas e disciplinas (abre `/grade/[codigo]`). **Ignoradas:** `guias` (vêm do banco, os
  guias de exemplo que o site não mostra — o app busca os guias reais no aparelho), `cursos` (sem
  tela) e `usuarios` (o app não tem perfis públicos).
- **Offline/erro:** se não há rede ou a API falha, um aviso diz que só guias e salas aparecem.
- **Buscas recentes:** até 8 termos no AsyncStorage (`aquario.buscas-recentes.v1`), gravados ao
  abrir um resultado ou confirmar a busca; o logout apaga junto com o cache.

## Notificações push (M10)

- **Consentimento:** as três categorias (prazos, vagas, entidades) começam desligadas; a permissão
  do sistema (Android 13+) só é pedida quando o usuário liga a primeira. Desligar tudo remove o
  aparelho da conta (`DELETE`), então nada é enviado sem opção ligada.
- **Token:** `getExpoPushTokenAsync({ projectId })` com o `projectId` do EAS
  (`src/lib/notifications/push.ts`). Sem `projectId` (ou na web) a tela avisa que push não está
  disponível e não pede permissão. O token fica no AsyncStorage só para o logout saber qual
  aparelho remover.
- **Sessão:** `signOut` chama `desregistrarAparelho` antes de apagar a sessão (melhor esforço: sem
  rede, o backend remove o token quando o Expo o invalidar); a exclusão de conta apaga os
  aparelhos em cascata no backend.
- **Abertura:** `useNotificationLinks` (no layout raiz, só com sessão e onboarding concluído) lê
  `useLastNotificationResponse` — cobre o app aberto pela notificação — e navega para `data.url`
  se `resolveLink` a reconhecer como rota interna.
- **Backend e configuração:** contrato, gatilhos de envio e o que falta (EAS, FCM, development
  build) em [`docs/api/notificacoes-push.md`](api/notificacoes-push.md).
