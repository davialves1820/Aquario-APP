# Núcleo do planejador de matrícula

Cópia da lógica do planejador do site do Aquário (`src/lib/shared/planner/` e dependências), para
o app dar **os mesmos resultados** que o site com as mesmas entradas (issue #35). Não há telas
aqui: só TypeScript puro (solver, pré-requisitos, bloqueios, progresso, ofertas e tipos).

| Origem                                                                                       | Commit                                     |
| -------------------------------------------------------------------------------------------- | ------------------------------------------ |
| [aquario-ufpb/aquario](https://github.com/aquario-ufpb/aquario) (licença MIT, como este app) | `1926611a4d9cf5fee5fc87e349119c8d68c67e02` |

## Estrutura

A árvore de pastas é a mesma do site, para os imports relativos não mudarem:

| Aqui                                            | No site                      |
| ----------------------------------------------- | ---------------------------- |
| `planner/` (+ `__tests__/`)                     | `src/lib/shared/planner/`    |
| `calendario/utils.ts`, `constants.ts`           | `src/lib/shared/calendario/` |
| `sigaa/curriculum-code.ts`                      | `src/lib/shared/sigaa/`      |
| `types/curriculo.types.ts`, `sigaa-academic.ts` | `src/lib/shared/types/`      |

## Diferenças em relação ao site

Nenhuma muda o comportamento:

- **Tipos:** o app usa `noUncheckedIndexedAccess`; índices garantidos por laço ou checagem de
  tamanho receberam `!` (`solver.ts`, `requirements.ts`, `requirement-graph.ts`,
  `course-match.ts`, `semester.ts`, `calendario/utils.ts`).
- **Zod v4:** `z.record(valor)` virou `z.record(z.string(), valor)` em `planner/types.ts` (o site
  usa zod v3).
- Os testes em `planner/__tests__/` são os do site, sem alteração; rodam no Jest do app e ficam
  fora do `tsc` (exclusão no `tsconfig.json`), porque usam índices sem checagem.

## Como sincronizar com o site

1. No clone do site, veja o que mudou desde o commit acima:
   `git diff 1926611a4d9 -- src/lib/shared/planner src/lib/shared/calendario/utils.ts src/lib/shared/calendario/constants.ts src/lib/shared/sigaa/curriculum-code.ts src/lib/shared/types/curriculo.types.ts src/lib/shared/types/sigaa-academic.ts`
2. Copie os arquivos alterados para as mesmas pastas aqui e reaplique as diferenças acima.
3. Rode `npm run type-check` e `npx jest src/lib/planejador`, e atualize o commit nesta página.

## Desempenho

A busca do solver tem limite de 100 mil nós ou 1,5 s (`solver.ts`, `budget`). No site ela roda num
Web Worker; no app roda na thread de JavaScript, então a tela deve iniciar o cálculo fora da
renderização e mostrar um indicador de progresso.
