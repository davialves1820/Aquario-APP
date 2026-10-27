# Contribuindo com o Aquário App

Obrigado pelo interesse! Este guia segue as mesmas convenções do
[repositório web](https://github.com/aquario-ufpb/aquario/blob/main/CONTRIBUTING.md),
para que o código flua bem entre os dois projetos.

## Fluxo

1. Crie (ou pegue) uma issue descrevendo o trabalho.
2. Crie uma branch a partir de `main` seguindo o padrão abaixo.
3. Faça commits pequenos no formato Conventional Commits.
4. Abra um pull request usando o template; o CI precisa passar.
5. Pelo menos uma revisão aprovada antes do merge.

## Branches

```
<tipo>/<descricao-curta-em-kebab-case>
```

| Tipo        | Uso                                    | Exemplo                       |
| ----------- | -------------------------------------- | ----------------------------- |
| `feat/`     | Nova funcionalidade                    | `feat/m02-minhas-disciplinas` |
| `fix/`      | Correção de bug                        | `fix/login-token-expirado`    |
| `docs/`     | Documentação                           | `docs/guia-de-testes`         |
| `refactor/` | Refatoração sem mudar comportamento    | `refactor/api-client`         |
| `test/`     | Testes                                 | `test/auth-provider`          |
| `chore/`    | Manutenção, dependências, configuração | `chore/atualiza-expo-sdk`     |
| `ci/`       | Pipelines (GitHub Actions, EAS)        | `ci/eas-preview`              |

Sempre que possível, inclua o código do módulo do TAP (`m01` … `m10`) no nome.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/pt-br/), mensagem em inglês
(como no repositório web):

```
feat: add weekly schedule screen
fix: clear session when token expires
docs: document EAS build profiles
test: cover api client error handling
chore: bump expo sdk
```

## Idiomas

| Contexto           | Idioma    |
| ------------------ | --------- |
| Código             | Inglês    |
| Texto da interface | Português |
| Commits            | Inglês    |
| Documentação       | Português |

Nomes de domínio que vêm da API (`usuario`, `disciplina`, `entidade`, `senha`...) são
mantidos como na API para evitar traduções e mapeamentos desnecessários.

## Padrões de código

- Arquivos em **kebab-case** (`user-card.tsx`, `use-auth.ts`) — verificado pelo ESLint.
  Exceções: arquivos especiais do Expo Router (`_layout.tsx`, `+not-found.tsx`, `[id].tsx`).
- Use `type` em vez de `interface`.
- Sem `console.log` no código commitado.
- Componentes interativos com `accessibilityRole`/`accessibilityLabel` e alvo de toque
  mínimo de 44 px (`MinTouchTarget`).
- Nenhum segredo no repositório. Variáveis `EXPO_PUBLIC_*` vão para o bundle — são públicas.
- Nunca armazene credenciais do SIGAA no aparelho.

## Antes de abrir o PR

```bash
npm run check-all       # lint + formatação + tipos
npm run test:coverage   # testes com cobertura mínima de 70%
```

Os hooks do Husky rodam `lint-staged` no commit e `check-all` + testes no push.

## Mudanças na API

Se o app precisar de um endpoint novo ou alteração no backend (E4 do TAP), abra o PR no
repositório [`aquario-ufpb/aquario`](https://github.com/aquario-ufpb/aquario) e referencie-o
no PR do app.
