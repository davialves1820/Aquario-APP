# Proposta E4: autoexclusão de conta (`DELETE /api/usuarios/me`)

**Status:** pendente, precisa de PR no repositório [`aquario-ufpb/aquario`](https://github.com/aquario-ufpb/aquario).
**Motivo:** a Google Play exige que o app permita excluir a conta por dentro do app
([política de exclusão de conta](https://support.google.com/googleplay/android-developer/answer/13327111)).
**Usado por:** `authService.deleteAccount(usuarioId)` (hoje chama `DELETE /usuarios/{id}`, que o backend recusa com 403 para não admins; trocar por `/usuarios/me` quando o contrato abaixo existir) → tela `src/app/excluir-conta.tsx` (M01, issue #2).

## Situação atual da API

- `DELETE /api/usuarios/[id]` existe, mas usa `withAdmin` e **bloqueia a autoexclusão**
  ("Você não pode deletar sua própria conta.").
- Não há rota para o próprio usuário excluir a conta.

Enquanto o endpoint não existir, o app recebe 403/404/405 e oferece a solicitação por e-mail para
`aquarioufpb@gmail.com` como alternativa, o que a Play Store também aceita como caminho temporário.

## Contrato proposto

```
DELETE /api/usuarios/me
Authorization: Bearer <jwt>

200 { "message": "Conta excluída com sucesso." }
401 TOKEN_MISSING | TOKEN_INVALID
409 { "code": "HAS_DEPENDENCIES", "message": "..." }   # se houver regra de bloqueio (ver abaixo)
```

## Implementação sugerida

`src/app/api/usuarios/me/route.ts`:

```ts
import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import { getContainer } from "@/lib/server/container";
import { withAuth } from "@/lib/server/services/auth/middleware";
import { ApiError } from "@/lib/server/errors";
import { recordAuditLog } from "@/lib/server/services/audit-log";

export function DELETE(request: Request) {
  return withAuth(request, async (req, usuario) => {
    try {
      const { usuariosRepository, blobStorage } = getContainer();

      await recordAuditLog(req, usuario, {
        action: "usuario.self_deleted",
        resourceType: "usuario",
        resourceId: usuario.id,
        metadata: {},
      });

      await usuariosRepository.delete(usuario.id);

      if (usuario.urlFotoPerfil) {
        await blobStorage.delete(usuario.urlFotoPerfil).catch(() => undefined);
      }

      return NextResponse.json({ message: "Conta excluída com sucesso." });
    } catch {
      return ApiError.internal("Erro ao excluir conta");
    }
  });
}
```

## Pontos para decidir com os mantenedores

1. **Vagas criadas pelo usuário:** `Vaga.criadoPor` tem `onDelete: Cascade`, então excluir a conta
   apaga as vagas que a pessoa publicou pela entidade. Pode ser melhor trocar para `SetNull` ou
   transferir as vagas para a entidade.
2. **Admin único de entidade:** bloquear com `409 HAS_DEPENDENCIES` ou permitir?
3. **Dados do SIGAA:** as tabelas `Sigaa*` já usam `Cascade`. Confirmar que nenhum dado acadêmico
   sobra (LGPD).
4. **Audit log:** `actorUsuario` usa `SetNull`, então o registro fica sem referência ao usuário.
   Confirmar se isso atende à LGPD.
5. **Testes:** seguir `src/app/api/usuarios/[id]/__tests__/delete-user.test.ts` como modelo.
