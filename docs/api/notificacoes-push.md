# E4: notificações push opcionais (M10)

**Status:** implementado na branch `feat/push-dispositivos` do repositório
[`aquario-ufpb/aquario`](https://github.com/aquario-ufpb/aquario), aguardando PR e deploy.
**Usado por:** `src/lib/api/services/push.ts`, `src/hooks/use-push.ts` e a tela
`src/app/notificacoes.tsx` (M10, issue #11).

## Contrato

Todas as rotas exigem `Authorization: Bearer <jwt>` e respondem `Cache-Control: private, no-store`.

```
GET /api/usuarios/me/push-dispositivos?token=<ExponentPushToken[...]>
200 { "registrado": boolean, "preferencias": { "prazos": bool, "vagas": bool, "entidades": bool } }
    (tudo false se o aparelho não estiver registrado nesta conta)

PUT /api/usuarios/me/push-dispositivos
{ "token": "ExponentPushToken[...]", "plataforma": "android" | "ios",
  "preferencias": { "prazos": bool, "vagas": bool, "entidades": bool } }
200 { "registrado": true, "preferencias": {...} }
400 token, plataforma ou preferências inválidos

DELETE /api/usuarios/me/push-dispositivos?token=<ExponentPushToken[...]>
204 (idempotente; só remove o aparelho desta conta)
```

- O **token é a chave**: se outra pessoa entrar no mesmo celular e ativar notificações, o aparelho
  passa para a conta dela. A exclusão da conta apaga os aparelhos em cascata.
- O app chama `PUT` quando alguma categoria é ligada, `DELETE` quando todas são desligadas e
  **no logout** (antes de apagar a sessão). Nada é enviado sem uma categoria ligada (LGPD).

## Quando o backend envia

| Categoria   | Gatilho                                                      | `data.url` no app  |
| ----------- | ------------------------------------------------------------ | ------------------ |
| `vagas`     | `POST /api/vagas` (vaga criada)                              | `/vagas/<id>`      |
| `entidades` | primeira publicação de projeto com entidade autora principal | `/projetos/<slug>` |
| `prazos`    | cron diário 8h (Brasília): eventos do calendário de amanhã   | `/calendario`      |

O envio usa o Expo Push Service (lotes de 100) depois da resposta da rota (`after`) e remove os
tokens que o Expo marcar como `DeviceNotRegistered`. Ao tocar na notificação, o app abre
`data.url` com `resolveLink` (só rotas internas são aceitas).

## O que falta para funcionar em aparelhos

1. **Projeto EAS:** `npx eas-cli@latest init` grava `extra.eas.projectId` no `app.json`. Sem ele o
   app mostra "ainda não disponível nesta versão" e não pede permissão.
2. **FCM (Android):** criar o app Android no Firebase, enviar a chave da conta de serviço FCM V1
   com `npx eas-cli@latest credentials` e adicionar o `google-services.json` (`android.googleServicesFile`
   no `app.json`). Ver a [documentação do Expo](https://docs.expo.dev/push-notifications/push-notifications-setup/).
3. **Development build:** push não funciona no Expo Go; use `eas build --profile development`.
4. **Backend:** aplicar a migration `20261103000000_add_push_devices` e manter o `CRON_SECRET`
   configurado na Vercel (já usado pelo cron do SIGAA).
