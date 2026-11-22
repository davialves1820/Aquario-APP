# Publicação na Google Play

O build é feito na nuvem com o **EAS Build** e enviado com o **EAS Submit**. Os perfis estão em `eas.json`:

| Perfil        | Saída | Uso                                                        |
| ------------- | ----- | ---------------------------------------------------------- |
| `development` | APK   | Development build (precisa do Metro rodando)               |
| `preview`     | APK   | Teste interno: instala direto no aparelho/emulador         |
| `production`  | AAB   | Envio para a Play Store (`versionCode` incrementa sozinho) |

## 0. Testar o build de release no emulador (sem celular)

Não precisa de conta nem de nuvem. No Android Studio, inicie um AVD (Device Manager) e rode:

```bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME=~/Library/Android/sdk
npx expo run:android --variant release
```

Isso gera um build otimizado (Hermes, minificado), igual ao da loja, e o instala no emulador.
A pasta `android/` é gerada e está no `.gitignore`; nunca a edite à mão.

## 1. Uma vez só: EAS

```bash
npx eas-cli@latest login
npx eas-cli@latest init   # cria o projectId e grava em app.json (`extra.eas.projectId`) - commite
```

O `projectId` também é exigido pelo push (`src/lib/notifications/push.ts`).

## 2. Push no Android (Firebase / FCM)

Sem isso o app funciona, mas não recebe push remoto (lembretes locais do calendário não dependem disso).

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com) e adicione um app Android com o pacote `com.aquarioufpb.app`.
2. Baixe o `google-services.json`.
3. Entregue-o ao build, sem commitar (o repositório é público):

   ```bash
   npx eas-cli@latest env:create --name GOOGLE_SERVICES_JSON --type file \
     --value ./google-services.json --environment production --visibility secret
   ```

   O `app.config.js` lê essa variável (ou um `google-services.json` na raiz, em builds locais).

4. No Firebase: Configurações › Contas de serviço › gerar chave privada (FCM V1) e envie ao EAS:
   `npx eas-cli@latest credentials` › Android › Google Service Account Key for FCM V1.

## 3. Conta e ficha no Play Console

1. Conta de desenvolvedor em <https://play.google.com/console> (taxa única de US$ 25).
2. Contas pessoais novas precisam de **teste fechado com ao menos 12 testadores por 14 dias** antes de liberar produção. Confira a regra vigente no Console. Contas de organização têm requisitos diferentes.
3. Criar o app: nome "Aquário", pt-BR, App, Gratuito.
4. Ficha da loja: ícone 512×512, gráfico de recursos 1024×500, no mínimo 2 capturas de tela de celular, descrição curta (80 caracteres) e completa.
5. Formulários obrigatórios:
   - **Política de privacidade**: <https://www.aquarioufpb.com/privacidade>;
   - **Segurança dos dados** (e-mail, nome, token de push, etc.);
   - **Classificação de conteúdo** e **Público-alvo**;
   - **Exclusão de conta**: Perfil › Excluir conta no app (`DELETE /usuarios/me`); URL web: <https://www.aquarioufpb.com/excluir-conta>;
   - **Permissões sensíveis**: nenhuma. O app não declara `USE_EXACT_ALARM` nem `SCHEDULE_EXACT_ALARM`: os lembretes do calendário usam alarme inexato (`setAndAllowWhileIdle`), que dispara com o aparelho ocioso, só sem precisão de minuto. Assim não há formulário de declaração de alarme exato.

## 4. Build de produção

```bash
npm run check-all && npm run test:coverage
npx eas-cli@latest build -p android --profile production
```

Na primeira vez o EAS cria a keystore de upload. **Faça backup**: `npx eas-cli@latest credentials`.

## 5. Primeiro envio (manual)

A API do Google não cria a primeira versão de um app. Baixe o `.aab` do EAS e envie em
Play Console › Teste interno › Criar versão. Convide testadores por e-mail e use o link de opt-in.

## 6. Envios seguintes (automático)

1. Google Cloud: crie uma service account e ative a **Google Play Android Developer API**.
2. Play Console › Usuários e permissões: convide o e-mail da service account com permissão de gerenciar versões.
3. Gere a chave JSON e cadastre-a no EAS (`eas credentials` › Google Service Account Key for Play Store Submissions), ou use `serviceAccountKeyPath` em `eas.json` (**nunca** commite o JSON).
4. Envie:

   ```bash
   npx eas-cli@latest submit -p android --profile production --latest
   ```

   O `eas.json` envia para a trilha `internal` como rascunho. Promova pelo Console para fechado e produção.

## 7. Novas versões

Suba `version` no `app.json` quando fizer sentido (o `versionCode` é remoto e automático), rode o build de produção e o submit. Mudanças nativas (plugins, permissões) sempre exigem novo build.
