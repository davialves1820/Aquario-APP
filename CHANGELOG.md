# Changelog

Todas as mudanças relevantes deste projeto são documentadas aqui.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa
[versionamento semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

### Adicionado

- **M01 — Login e onboarding** (#2): onboarding no primeiro acesso, cadastro com centro e curso,
  recuperação de senha, verificação de e-mail com reenvio, aviso de rate limit, renovação
  automática do JWT e exclusão de conta no app (com alternativa por e-mail até o endpoint
  o backend liberar a autoexclusão em `DELETE /usuarios/{id}`).
- Pedido opcional de permissão de notificações no último slide do onboarding (`expo-notifications`).
- Componentes `SelectField` e `FormMessage`; variantes `danger` e `ghost` do `Button`.
- Validação dos formulários com zod, espelhando as regras do backend.

### Corrigido

- A URL padrão da API passa a usar `www.aquarioufpb.com`, para não perder o token no redirect.

- Ambiente base do app (M3 do TAP): Expo SDK 58 + TypeScript, Expo Router com abas e rota de
  login protegida, cliente da API do Aquário, sessão com token no armazenamento seguro,
  React Query, tema claro/escuro com a identidade do Aquário.
- Qualidade: ESLint, Prettier, Jest com cobertura mínima de 70%, Husky + lint-staged.
- CI no GitHub Actions e workflow manual de builds com EAS.
- Documentação de desenvolvimento, arquitetura e contribuição.
