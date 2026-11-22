# E4: autoexclusão de conta (`DELETE /api/usuarios/me`)

**Status:** implementado no PR [aquario-ufpb/aquario#285](https://github.com/aquario-ufpb/aquario/pull/285), aguardando revisão e release para produção.
**Motivo:** a Google Play exige que o app permita excluir a conta por dentro do app
([política de exclusão de conta](https://support.google.com/googleplay/android-developer/answer/13327111)).
**Usado por:** `authService.deleteAccount()` → tela `src/app/excluir-conta.tsx` (M01, issue #2).

## Comportamento

- Apaga perfil, disciplinas, planejamentos, dados do SIGAA, sessões, aparelhos de push e vínculos
  com entidades (o vínculo passou a `ON DELETE CASCADE`).
- Projetos em que a pessoa é a única autora são apagados; nos compartilhados, outro autor (de
  preferência a entidade) vira o principal.
- Vagas que a pessoa publicou continuam na entidade; a API mostra a entidade como `publicador`.
- `MASTER_ADMIN` recebe 403 e deve ser removido por outro administrador.
- URLs públicas para o Play Console: <https://www.aquarioufpb.com/excluir-conta> e
  <https://www.aquarioufpb.com/privacidade>.

Enquanto a release do backend não chega à produção, `DELETE /usuarios/me` cai na rota de admin
`/usuarios/[id]` e responde 403; o app trata 403/404/405 oferecendo a solicitação por e-mail para
`aquarioufpb@gmail.com`, caminho que a Play Store também aceita.

## Contrato

```
DELETE /api/usuarios/me
Authorization: Bearer <jwt>

200 { "message": "Conta excluída com sucesso." }
401 TOKEN_MISSING | TOKEN_INVALID
403 FORBIDDEN          # administrador da plataforma
500 INTERNAL_ERROR     # nada foi apagado (transação)
```

As decisões de modelagem (vagas, admin único de entidade, LGPD do audit log) estão descritas no PR do backend.
