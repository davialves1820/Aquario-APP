# Changelog

Todas as mudanças relevantes deste projeto são documentadas aqui.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa
[versionamento semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

### Adicionado

- **Capturas da Google Play** (`docs/loja/capturas/`): telas da 1.0.0 para celular, tablets de 7"
  e 10", Chromebook e dobrável, nos tamanhos que o Play Console aceita.
- **Editar perfil**: nova tela no Perfil para corrigir o nome ou trocar de centro e curso. As
  disciplinas já marcadas são mantidas. Usa `PATCH /usuarios/me`; enquanto o site não publica essa
  rota, a tela orienta a pedir a troca por e-mail. Com o SIGAA conectado, a troca de curso continua
  sendo feita pelo SIGAA.
- **Aviso de falta de internet**: as telas com cabeçalho (Projetos, Vagas, Entidades, Planejador,
  Adicionar disciplina e outras) mostram "Você está sem internet" enquanto o aparelho está offline,
  e o conteúdo carrega sozinho quando a conexão volta. Início, Disciplinas, Calendário e Grade
  mostram o mesmo aviso quando não há dados salvos.

### Alterado

- **Ficha da loja** (`docs/loja/FICHA.md`): segurança dos dados e classificação etária refletem a
  1.0.0 (fotos de perfil e capas, projetos e vagas publicados pelo app, histórico de busca).
- **Pacotes do Expo atualizados** para as versões recomendadas do SDK 58 (`expo-router` 58.1,
  `react-native-screens` 4.31, `react-native` 0.88.2 e outros 11), o que volta a deixar o Expo
  Doctor e o CI verdes.

### Corrigido

- **Dados acadêmicos**: enquanto o site não publica a integração com o SIGAA, a tela explica isso em
  vez de mostrar "Erro inesperado".
- **Botões travados sem internet**: salvar algo offline (adicionar disciplina, publicar vaga etc.)
  deixava a tela presa em "salvando" sem explicação. Agora o erro de conexão aparece na hora.
- **Lembretes do calendário offline**: agendar e cancelar lembretes volta a funcionar sem internet,
  já que eles ficam no próprio aparelho.
- **Perda de disciplinas ao adicionar**: se a lista do semestre ainda não tinha carregado, adicionar
  uma turma gravava só ela e apagava as outras. A lista atual agora é buscada antes de gravar.

## [1.0.0] - 2026-12-08

Primeira versão do Aquário App, enviada para revisão na Google Play.

### Adicionado

- **Publicar e editar projetos** (#39, parte 2): "Publicar projeto" no catálogo, para qualquer
  pessoa logada, em nome próprio ou de uma entidade que administra, e "Editar projeto" no
  detalhe para quem a API deixa editar (autores, administradores da entidade principal e da
  plataforma). O formulário tem título, subtítulo, texto em Markdown, capa (corte 16:9, enviada
  em `/upload/projeto-image`), período (MM/AAAA), links, tags e coautores (pessoas pela busca
  `GET /usuarios?search=` e entidades). A edição também muda a situação (publicado, rascunho ou
  arquivado) e só chama `PUT /projetos/[slug]/autores` quando os autores mudam. Capas enviadas e
  não salvas são apagadas, como no site. O detalhe passa a buscar o projeto com o token, para
  que autores vejam os próprios rascunhos.
- **Divulgar e excluir vagas** (#39, parte 1): administradores de uma entidade (vínculo atual
  como ADMIN) e da plataforma veem "Divulgar vaga" no mural e "Excluir vaga" no detalhe das
  vagas das suas entidades. O formulário tem os campos e as validações do site e do schema da
  API (`POST /vagas`); a exclusão usa `DELETE /vagas/[id]`. A API não tem rota de edição de
  vagas, então editar continua fora do app e do site.
- **Grade curricular de outros cursos** (#38): seletor de curso na tela da grade (padrão: o curso
  do usuário), com a lista de `GET /cursos`. Em outro curso, os status cruzam as disciplinas que
  o usuário já cursou ou está cursando (mesma disciplina ou mesmo código no SIGAA) e a marcação
  fica desativada, porque o backend só aceita marcações no curso do próprio usuário. Cada curso
  tem a sua entrada no cache persistido, assim como a lista de cursos.
- **Sobre o Aquário e recursos** (#40): tela "Sobre o Aquário" no Perfil (o que é a plataforma,
  quem mantém, licença MIT, links para o site, os repositórios e a política de privacidade,
  e-mail de contato e versão do app) e atalho "SIGAA Caiu?" no Explorar, que abre o monitor do
  SIGAA (sigaacaiu.com) no navegador.
- **Planejador de matrícula** (#35, parte 2): tela no Explorar que usa o núcleo copiado do site.
  Curso da consulta pública do SIGAA (identificado pelo perfil/SIGAA), semestre atual ou próximo,
  oferta via `GET /planejador/ofertas`, prioridades por disciplina (só as cursáveis), turnos
  indisponíveis, limites (disciplinas, carga, dias/janelas, reservas) e as 10 melhores combinações
  com o motivo das disciplinas que ficaram de fora. A opção escolhida pode ir para Minhas
  Disciplinas quando o semestre planejado é o letivo atual. Se o servidor ainda não tem o
  planejador (hoje só no staging), a tela avisa.

- **Núcleo do planejador de matrícula** (#35, parte 1): lógica do planejador do site (solver de
  combinações de turmas, pré-requisitos, bloqueios, progresso e ofertas) copiada para
  `src/lib/planejador/` a partir do commit `1926611` do repositório do Aquário, com os 145 testes
  de origem. Só mudanças de tipo para `noUncheckedIndexedAccess` e o `z.record` do zod v4; as
  telas vêm na parte 2. Ver `src/lib/planejador/README.md`.

- **Perfil completo e perfis públicos** (#36): foto de perfil trocada pelo seletor de fotos do
  sistema (corte quadrado, até 5 MB, `POST /upload/photo`) ou removida; tela "Minhas entidades"
  para adicionar vínculos (entidade e mês de início), encerrar e remover
  (`/usuarios/me/membros`); perfil público de estudantes (`/usuarios/slug/[slug]` e
  `/usuarios/[id]/membros`) aberto pelos membros das entidades e pelos autores dos projetos.
  O `expo-image-picker` entra sem permissão de câmera nem de microfone.

- **Catálogo de projetos** (#37): tela "Projetos" no Explorar com todos os projetos publicados,
  busca no servidor (com debounce), filtro pelo tipo do autor (pessoais, laboratórios, grupos,
  ligas), as seis ordenações do site e rolagem infinita (`GET /projetos`, 20 por página). Os
  cartões mostram quem assina o projeto e abrem o detalhe existente.

- **Dados acadêmicos do SIGAA** (#34): tela "Dados acadêmicos (SIGAA)" no Perfil com CRA, prazo
  máximo de conclusão, progresso em horas por tipo de componente, prazos das turmas e notas por
  semestre, lidos de `GET /usuarios/me/academico`. Conectar, sincronizar e desconectar abrem o
  fluxo do site no navegador (o app nunca recebe a senha do SIGAA) e a tela recarrega ao voltar.
  Notas e CRA ficam só em memória: a raiz `sigaa` não vai para o cache em disco.

- **Calendário de turmas** (#33): em Minhas Disciplinas, "Adicionar disciplina" abre a oferta do
  SACI (turmas com nome, docente, horário e sala), com busca, aviso de conflito de horário e troca
  de turma; "Horário manual" cadastra disciplinas fora da oferta (busca em `/disciplinas/search` e
  código de horário do SIGAA). A grade é salva com `PUT /usuarios/me/semestres/ativo/disciplinas`,
  o mesmo contrato do site, e cada disciplina pode ser removida. "Exportar para agenda" gera um
  `.ics` com um evento semanal por aula até o fim do semestre e abre o compartilhamento do sistema.

- **M10 — Notificações push opcionais** (#11): tela "Notificações" no Perfil com prazos
  acadêmicos, novas vagas e novidades das entidades, todas desligadas por padrão; a permissão só
  é pedida ao ligar a primeira. O aparelho é registrado com o token Expo na nova rota
  `/usuarios/me/push-dispositivos` (PR no backend), removido ao desligar tudo e no logout; tocar
  na notificação abre a tela da vaga, do projeto ou o calendário. Sem `projectId` do EAS a tela
  avisa que o push ainda não está disponível. Ver `docs/api/notificacoes-push.md`.

- **M09 — Busca global** (#10): busca única aberta pelo Início e pelo Explorar. Guias e salas são
  buscados no aparelho a cada tecla (e funcionam offline); entidades, projetos, vagas, disciplinas
  e páginas vêm de `GET /search` com debounce, cancelamento e sem piscar a lista. Resultados
  agrupados por tipo levam à tela de cada módulo (páginas do site que o app não tem abrem no
  navegador). Buscas recentes no aparelho, apagadas no logout. Os guias de exemplo da API,
  cursos e usuários não entram, por não terem tela no app.

- **M08 — Vagas** (#9): vagas abertas publicadas pelas entidades (`GET /vagas`) em lista
  virtualizada, ordenada pelo prazo mais próximo, com filtros acessíveis por tipo e por categoria
  da entidade (mesmo mapeamento do site). Detalhe (`GET /vagas/[id]`) com prazo, salário, áreas,
  responsabilidades, requisitos, etapas, inscrição pelo navegador e atalho para o perfil da
  entidade. Compartilhamento com o link do site; links do site para vagas abrem as telas do app
  (`aquario://vagas/<id>`). Vagas encerradas não aparecem e, abertas por link, ficam sinalizadas.

- **M07 — Guias** (#8): os mesmos guias que o site mostra (Bem-vindo, Grupos, Informações e um por
  curso), lidos do repositório aquario-guias por `npm run sync:guias` com as regras do provider do
  site (o `GET /guias` da API não é o que a página usa). Guia do curso do aluno em destaque, índice
  por seção e subseção, leitura com próxima/anterior e deep link `aquario://guias/...`. Texto
  empacotado (abre offline); imagens pela rota `/api/content-images` com cache em disco e tela cheia
  no toque. Links do site abrem as telas do app; externos, o navegador (`expo-web-browser`).

### Alterado

- **Markdown** (guias e projetos): títulos com nível, listas numeradas, links clicáveis e imagens;
  antes links e imagens viravam texto.

- **M06 — Mapas do CI** (#7): plantas do CI (subsolo ao 3º andar) e do LASER com seletor de prédio
  e andar, zoom por pinça, arrasto e toque duplo para voltar (Gesture Handler 3, API de hooks, e
  Reanimated). Busca por sala, laboratório ou professor que troca de andar, destaca e centraliza o
  local; detalhes com tipo, capacidade, professores (perfil no SIGAA) e laboratórios (abrem o perfil
  da entidade). "Ver no mapa" na próxima aula e na grade semanal do M02, casando a sala do SACI com o
  mapa (`T 07` → `CI T07`). Os dados vêm do repositório aquario-mapas, empacotados no app por
  `npm run sync:mapas` (`src/content/mapas.json`), e funcionam sem internet.

- **M05 — Entidades e projetos** (#6): diretório das entidades do CI (`GET /entidades`) em lista
  virtualizada, com busca sem acento e filtro por tipo; perfil (`GET /entidades/slug/[slug]`) com
  descrição, local, links (só `http(s)`/`mailto`), projetos publicados e membros atuais e antigos;
  detalhe do projeto (`GET /projetos/[slug]`) com capa, período, tags, autores (entidades abrem o
  perfil), links e o texto em Markdown simples. Imagens com cache em disco via `expo-image`, com
  iniciais como alternativa, e caminhos relativos da API resolvidos para URL absoluta. Deep links
  `aquario://entidades/<slug>` e `aquario://projetos/<slug>`. Novos componentes `FilterChips` e
  `MarkdownText`.

- **M04 — Grade curricular** (#5): grade ativa do curso do usuário (`GET /curriculos/grade`) por
  período, com busca por nome/código, filtro por estado (concluída, cursando, disponível,
  bloqueada, sempre escrito além da cor), progresso nas obrigatórias e detalhe com carga, ementa,
  equivalências, pré-requisitos e as disciplinas que ela desbloqueia. Marcação de concluída/cursando
  em `POST /usuarios/me/disciplinas/marcar`, com curso e currículo esperados e atualização otimista.
  O status segue a precedência do site (SIGAA conhecido vence a marcação manual); do snapshot do
  SIGAA só código e status vão para o cache. A grade, pública, entra no cache em disco e abre
  offline. Itens da aba Explorar viram atalhos, com os módulos futuros como "em breve".
- **M03 — Calendário acadêmico** (#4): eventos do semestre em curso agrupados por mês, destaque
  das próximas datas, filtro por categoria e lembretes locais (`expo-notifications`, agendamento
  do sistema) às 8h, no dia ou 1/3 dias antes, com cancelamento. O calendário é público e entra no
  cache em disco, então abre offline.
- **M02 — Minhas Disciplinas** (#3): horário semanal por dia, card "Próxima aula" (também no Início),
  cache persistido no AsyncStorage para uso offline e aviso de dados em cache com a hora da última
  atualização. A sala vem da oferta publicada do SACI (`sa.ci.ufpb.br`), cruzada por código,
  turma e horário; fica oculta quando não há uma única turma correspondente.
- **M01 — Login e onboarding** (#2): onboarding no primeiro acesso, cadastro com centro e curso,
  recuperação de senha, verificação de e-mail com reenvio, aviso de rate limit, renovação
  automática do JWT e exclusão de conta no app (com alternativa por e-mail até o endpoint
  o backend liberar a autoexclusão em `DELETE /usuarios/{id}`).
- Pedido opcional de permissão de notificações no último slide do onboarding (`expo-notifications`).
- Componentes `SelectField` e `FormMessage`; variantes `danger` e `ghost` do `Button`.
- Validação dos formulários com zod, espelhando as regras do backend.

### Corrigido

- Links do site para `/projetos/<slug>` abrem o detalhe do projeto no app (antes iam para o
  navegador), o que também vale para as notificações de novos projetos.
- A URL padrão da API passa a usar `www.aquarioufpb.com`, para não perder o token no redirect.

- Ambiente base do app (M3 do TAP): Expo SDK 58 + TypeScript, Expo Router com abas e rota de
  login protegida, cliente da API do Aquário, sessão com token no armazenamento seguro,
  React Query, tema claro/escuro com a identidade do Aquário.
- Qualidade: ESLint, Prettier, Jest com cobertura mínima de 70%, Husky + lint-staged.
- CI no GitHub Actions e workflow manual de builds com EAS.
- Documentação de desenvolvimento, arquitetura e contribuição.

[Não lançado]: https://github.com/davialves1820/Aquario-APP/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/davialves1820/Aquario-APP/releases/tag/v1.0.0
