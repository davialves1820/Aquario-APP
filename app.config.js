const fs = require("node:fs");

/**
 * Estende o app.json. O `google-services.json` (Firebase/FCM, necessário para push no Android)
 * vem da variável de arquivo `GOOGLE_SERVICES_JSON` do EAS ou, localmente, da raiz do projeto.
 * Sem ele o build continua funcionando, só que sem notificações push.
 */
module.exports = ({ config }) => {
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON ??
    (fs.existsSync("./google-services.json") ? "./google-services.json" : undefined);

  return {
    ...config,
    android: { ...config.android, ...(googleServicesFile ? { googleServicesFile } : {}) },
  };
};
