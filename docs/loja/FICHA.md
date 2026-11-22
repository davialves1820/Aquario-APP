# Ficha da Google Play: Aquário

Material pronto para preencher o Play Console. Os textos respeitam os limites da loja (contagem
conferida). Antes de enviar, revise com a equipe os itens marcados com **decidir**.

## Detalhes do app

| Campo                   | Valor                                                                            | Limite    |
| ----------------------- | -------------------------------------------------------------------------------- | --------- |
| Nome do app             | `Aquário: CI UFPB`                                                               | 16/30     |
| Descrição curta         | `Disciplinas, calendário, mapas, vagas e guias do Centro de Informática da UFPB` | 78/80     |
| Descrição completa      | [`descricao-completa.txt`](descricao-completa.txt) (copie o arquivo inteiro)     | 1728/4000 |
| Idioma padrão           | Português (Brasil), pt-BR                                                        |           |
| App ou jogo             | App                                                                              |           |
| Categoria               | Educação                                                                         |           |
| Tags                    | Educação, Produtividade, Referência (o Console sugere as opções)                 |           |
| Gratuito ou pago        | Gratuito                                                                         |           |
| E-mail de contato       | `aquarioufpb@gmail.com`                                                          |           |
| Site                    | `https://www.aquarioufpb.com`                                                    |           |
| Política de privacidade | `https://www.aquarioufpb.com/privacidade`                                        |           |

O nome evita "UFPB" sozinho e a descrição termina dizendo que o app **não é oficial da UFPB**: a
política de falsificação de identidade do Play recusa apps que pareçam oficiais de uma instituição
sem autorização. **Decidir:** se houver autorização formal do CI, dá para citar no texto.

## Recursos gráficos

| Recurso                     | Especificação do Play                        | Arquivo                                                 |
| --------------------------- | -------------------------------------------- | ------------------------------------------------------- |
| Ícone                       | 512×512 PNG, 32 bits                         | `icone-512.png`                                         |
| Gráfico de recursos         | 1024×500 PNG ou JPG, sem transparência       | `grafico-recursos.png` (fonte: `grafico-recursos.html`) |
| Capturas de tela de celular | 2 a 8, proporção 9:16, lado de 320 a 3840 px | Roteiro em [Capturas de tela](#capturas-de-tela)        |

Para refazer o gráfico depois de editar o HTML (abre a fonte Outfit pela internet):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --hide-scrollbars \
  --window-size=1024,500 --screenshot=docs/loja/grafico-recursos.png docs/loja/grafico-recursos.html
```

## Capturas de tela

Use um build de release (`npx expo run:android --variant release` no emulador, ou o APK do perfil
`preview`), aparelho em português, tema claro, relógio às 9:41 e bateria cheia
(`adb shell cmd demo` ou o "modo demonstração" das opções do desenvolvedor). Entre com a conta de
revisão abaixo, nunca com dados reais de um aluno.

| #   | Tela             | O que mostrar                                                    |
| --- | ---------------- | ---------------------------------------------------------------- |
| 1   | Início           | Card "Próxima aula" e atalhos dos módulos                        |
| 2   | Disciplinas      | Horário semanal com salas                                        |
| 3   | Calendário       | Mês com eventos e o diálogo de lembrete aberto                   |
| 4   | Grade curricular | Grade por período com status e uma disciplina com pré-requisitos |
| 5   | Mapas            | Andar do CI com uma sala destacada pela busca                    |
| 6   | Vagas            | Lista com filtros e prazo em dias                                |
| 7   | Entidade         | Perfil de um laboratório com projetos                            |
| 8   | Notificações     | Tela de preferências (mostra que tudo começa desligado)          |

Capture em 1080×1920 ou 1080×2400. Sem molduras com textos de "nº 1" ou preços: o Play recusa.

## Acesso ao app (obrigatório)

O app exige login, então o Play pede **instruções e uma conta de teste** para a revisão.
**Decidir / criar:** uma conta de revisão no site, com e-mail `.ufpb.br` controlado pela equipe,
e-mail verificado, curso Ciência da Computação e algumas disciplinas marcadas para as telas não
ficarem vazias. Instruções para o revisor:

> Entre com o e-mail e a senha abaixo na tela inicial. Todos os módulos ficam disponíveis após o
> login. Notificações push são opcionais e ficam em Perfil › Notificações.

Não coloque essa senha no repositório; preencha direto no Console.

## Anúncios

O app **não contém anúncios**.

## Classificação de conteúdo (questionário IARC)

Categoria: **Referência, notícias ou educação**. Respostas sugeridas:

- Violência, medo, sexualidade, linguagem imprópria, drogas, jogos de azar: **não**.
- Interação entre usuários (chat, mensagens): **não**. O app não tem troca de mensagens.
- Conteúdo gerado por usuários: **sim, exibe**. Mostra projetos e vagas publicados por
  entidades e usuários no site (moderados pelos administradores da plataforma).
- Compartilha localização do usuário: **não**.
- Compras digitais: **não**.

## Público-alvo e conteúdo

- Faixa etária: **18 anos ou mais** (estudantes universitários). **Decidir:** incluir 16–17 para
  calouros. Não marque menores de 13: isso aciona a política de Famílias.
- O app não é destinado a crianças nem atrai crianças.

## Segurança dos dados

Base: o que o app envia do aparelho (código em `src/lib/api`) e a
[política de privacidade](https://www.aquarioufpb.com/privacidade).

| Pergunta                                      | Resposta                                                                                                              |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| O app coleta ou compartilha dados do usuário? | Sim, coleta                                                                                                           |
| Dados criptografados em trânsito?             | Sim (HTTPS)                                                                                                           |
| O usuário pode pedir a exclusão dos dados?    | Sim, no app (Perfil › Excluir conta) e em `https://www.aquarioufpb.com/excluir-conta`                                 |
| Compartilha dados com terceiros?              | Não. Expo e Firebase entregam o push **em nome do Aquário** (prestadores de serviço não contam como compartilhamento) |

Tipos de dados **coletados**:

| Tipo no Console                                       | O que é                                             | Obrigatório? | Finalidade                                    |
| ----------------------------------------------------- | --------------------------------------------------- | ------------ | --------------------------------------------- |
| Informações pessoais › Nome                           | Nome no cadastro                                    | Obrigatório  | Funcionalidade do app, gerenciamento da conta |
| Informações pessoais › Endereço de e-mail             | E-mail institucional (login, cadastro, recuperação) | Obrigatório  | Funcionalidade do app, gerenciamento da conta |
| Informações pessoais › IDs de usuário                 | ID da conta no Aquário                              | Obrigatório  | Funcionalidade do app, gerenciamento da conta |
| Informações pessoais › Outras informações             | Centro e curso                                      | Obrigatório  | Funcionalidade do app                         |
| Atividade no app › Outro conteúdo gerado pelo usuário | Disciplinas marcadas como concluídas ou em curso    | Opcional     | Funcionalidade do app                         |
| IDs do dispositivo ou outros IDs                      | Token de notificação (Expo push token)              | Opcional     | Funcionalidade do app (notificações)          |

**Não coletados pelo app:** localização, fotos e vídeos, contatos, dados financeiros, saúde,
mensagens, histórico de navegação, analytics, registros de falhas. A senha é enviada só para
autenticar e é guardada no servidor como hash. Os dados do SIGAA são importados no site, não pelo
app (o app apenas os exibe).

**Decidir:** se o app ganhar analytics ou relatório de falhas (ex.: Sentry), esta seção e a
política de privacidade precisam ser atualizadas antes da nova versão.

## Permissões e declarações

- Permissões Android do build de produção (conferidas no `.aab` de 22/11):
  - **Usadas:** `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE` (rede e modo offline),
    `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`, `WAKE_LOCK` (lembretes e push),
    as permissões de badge de launchers e `BIND_GET_INSTALL_REFERRER_SERVICE`/`DUMP`, que vêm das
    bibliotecas de notificação e do Android Jetpack. Nenhuma exige declaração no Play.
  - **Bloqueadas** em `app.json` (`blockedPermissions`), porque vêm do template do Expo ou de
    bibliotecas e o app não usa: `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`,
    `WRITE_EXTERNAL_STORAGE`, `USE_BIOMETRIC`, `USE_FINGERPRINT`.
- Sem `USE_EXACT_ALARM`/`SCHEDULE_EXACT_ALARM`: sem formulário de alarme exato.
- App governamental, financeiro, de saúde ou de notícias: **não**.
- ID de publicidade: **não usa**. Conferido no `.aab` de produção de 22/11: nenhuma dependência
  inclui `com.google.android.gms.permission.AD_ID`. Responda "não" no formulário.
