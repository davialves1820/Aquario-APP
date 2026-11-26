# Aquário App

Aplicativo Android do [Aquário](https://aquarioufpb.com) — a plataforma open source do
Centro de Informática (CI) da UFPB que reúne entidades, projetos, vagas, guias, mapas,
calendário acadêmico e grade curricular.

O app leva o que o site já faz para a palma da mão, consumindo a
[API existente](https://github.com/aquario-ufpb/aquario) e acrescentando **notificações push**
e **acesso offline** às informações do semestre.

> Projeto da disciplina Gerência de Projetos de Software (GPS 2026.2 — CI/UFPB).
> Meta: publicação na Google Play até **18/12/2026**.

## Stack

| Camada       | Tecnologia                                                   |
| ------------ | ------------------------------------------------------------ |
| App          | React Native + [Expo](https://expo.dev) (SDK 58), TypeScript |
| Navegação    | Expo Router (rotas por arquivo em `src/app/`)                |
| Dados        | TanStack Query + cliente `fetch` tipado                      |
| Sessão       | JWT da API do Aquário em `expo-secure-store` (Keystore)      |
| Qualidade    | ESLint, Prettier, Jest + Testing Library, Husky              |
| Build / loja | EAS Build e EAS Submit (Google Play)                         |

## Começando

Pré-requisitos: Node.js 22 (`.nvmrc`), npm e o app **Expo Go** ou um emulador Android.

```bash
git clone https://github.com/davialves1820/Aquario-APP.git
cd Aquario-APP
npm install
cp .env.example .env.local   # opcional: por padrão usa a API de produção
npm start                    # abre o Metro; pressione "a" para Android
```

Detalhes de ambiente, scripts, arquitetura e fluxo de trabalho:

- [`docs/DESENVOLVIMENTO.md`](docs/DESENVOLVIMENTO.md) — guia de desenvolvimento (inclui como testar com o backend local)
- [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) — organização do código e decisões
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — branches, commits e pull requests

## Módulos (E3 do TAP)

| Código | Módulo                                                         | Status     |
| ------ | -------------------------------------------------------------- | ---------- |
| M01    | Login com conta Aquário, onboarding, sessão, exclusão de conta | 🟢 pronto¹ |
| M02    | Minhas Disciplinas (horário, próxima aula e sala, offline)     | 🟢 pronto  |
| M03    | Calendário acadêmico com lembretes (offline, filtro, avisos)   | 🟢 pronto  |
| M04    | Grade curricular e pré-requisitos                              | 🟢 pronto  |
| M05    | Entidades e projetos                                           | 🟢 pronto  |
| M06    | Mapas do CI                                                    | 🟢 pronto  |
| M07    | Guias dos cursos                                               | 🟢 pronto  |
| M08    | Vagas                                                          | 🟢 pronto  |
| M09    | Busca global                                                   | 🟢 pronto  |
| M10    | Notificações push                                              | 🟡 pronto² |

**Etapas concluídas (Incremento 1):**

1. **M01 — Login e onboarding:** onboarding no primeiro acesso, cadastro, recuperação de senha,
   verificação de e-mail, sessão segura (Keystore), renovação do JWT e exclusão de conta.
2. **M02 — Minhas Disciplinas:** horário semanal, card "Próxima aula" (também no Início), sala
   pela oferta do SACI e cache offline com aviso da última atualização. Montagem da grade pela
   oferta do SACI ou por horário manual, com aviso de conflitos, remoção e exportação `.ics`
   para a agenda (#33).
3. **M03 — Calendário acadêmico:** eventos do semestre agrupados por mês, destaque das próximas
   datas, filtro por categoria, lembretes locais (no dia, 1 ou 3 dias antes, às 8h) que disparam
   com o app fechado e podem ser cancelados, e abertura offline pelo mesmo cache do M02.
4. **M04 — Grade curricular:** grade ativa do curso por período, com busca e filtro por estado
   (concluída, cursando, disponível, bloqueada), progresso nas obrigatórias, detalhe com
   pré-requisitos e o que a disciplina desbloqueia, e marcação de concluída/cursando sincronizada
   com o site (atualização otimista). O status combina as marcações manuais e o SIGAA com a mesma
   precedência do site; a grade abre offline.
5. **M05 — Entidades e projetos:** diretório das entidades do CI em lista virtualizada, com busca
   e filtro por tipo; perfil com descrição, links, projetos e membros atuais/antigos; detalhe do
   projeto com capa, autores, links e texto. Imagens com cache em disco (`expo-image`) e deep link
   `aquario://entidades/<slug>`.
6. **M06 — Mapas do CI:** plantas do CI e do LASER com seletor de prédio e andar, zoom por pinça e
   arrasto, busca de sala, laboratório ou professor que destaca e centraliza o local, detalhes da
   sala (professores, laboratórios) e "Ver no mapa" a partir das aulas do M02. Os dados vêm do
   aquario-mapas, empacotados no app (`npm run sync:mapas`), então funcionam sem internet.
7. **M07 — Guias:** os mesmos guias do site (Bem-vindo, Grupos, Informações e um por curso), com
   o guia do curso do aluno em destaque, índice por seção, leitura com Markdown nativo (títulos,
   listas, links e imagens), próxima/anterior e links do site abrindo as telas do app. Texto
   empacotado do aquario-guias (`npm run sync:guias`), imagens com cache em disco.
8. **M08 — Vagas:** vagas abertas das entidades (`GET /vagas`), com filtros por tipo e por
   categoria da entidade (os mesmos do site), prazo em dias, detalhe com inscrição, requisitos e
   etapas, atalho para o perfil da entidade e compartilhamento com o link do site. Vagas
   encerradas não aparecem na lista e ficam sinalizadas, sem inscrição, quando abertas por link.
9. **M09 — Busca global:** um campo no Início e no Explorar que busca entidades, projetos, vagas,
   disciplinas e páginas (`GET /search`, com debounce) e, no aparelho, guias e salas — que
   continuam aparecendo sem internet. Resultados por tipo levam à tela de cada módulo; buscas
   recentes ficam no aparelho e são apagadas ao sair da conta.
10. **M10 — Notificações push:** tela no Perfil com prazos acadêmicos, novas vagas e novidades
    das entidades, todas desligadas até o usuário ligar (a permissão só é pedida aí). Logout tira
    o aparelho da conta; tocar na notificação abre a tela certa.

¹ A exclusão de conta automática usa `DELETE /usuarios/me`
([aquario-ufpb/aquario#285](https://github.com/aquario-ufpb/aquario/pull/285), ver
[`docs/api/excluir-conta.md`](docs/api/excluir-conta.md)); até a release do backend o app oferece a
solicitação por e-mail.

² O app está pronto; o envio depende do PR do backend e da configuração do projeto EAS e do
Firebase (FCM). Ver [`docs/api/notificacoes-push.md`](docs/api/notificacoes-push.md).

**Além dos módulos do TAP:** dados acadêmicos do SIGAA no Perfil (CRA, progresso, notas e prazos
das turmas, somente leitura; a conexão com o SIGAA é feita no site) (#34), catálogo de projetos
com busca, filtros e ordenação (#37) e perfil completo, com foto, vínculos com entidades e perfis
públicos (#36), planejador de matrícula com o mesmo solver do site (#35), tela "Sobre o Aquário"
e atalho para o monitor "SIGAA Caiu?" (#40), consulta da grade curricular de outros cursos (#38),
divulgação de vagas por administradores de entidades e publicação e edição de projetos (#39).

## Equipe

| Nome               | Papel                        |
| ------------------ | ---------------------------- |
| João Vitor Sampaio | Gerente do Projeto e PO      |
| Davi Alves         | Tech Lead mobile             |
| Gabriel Barbosa    | Desenvolvimento mobile / API |
| Miguel Lisboa      | UX/UI e front-end            |
| Allan Vasconcelos  | QA                           |

## Licença

[MIT](LICENSE). O Aquário App complementa a plataforma web e não substitui os sistemas
oficiais da UFPB.
