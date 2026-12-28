import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';
import { withOfflineEntities } from '@/lib/offline/entityAdapter';

const { appId, token, functionsVersion, appBaseUrl } = appParams;

// Configuração do SDK utilizada na etapa antiga em que o login funcionava.
// Não definir serverUrl vazio nem forçar uma URL alternativa no Electron.
export const remoteBase44 = createClient({
  appId,
  token,
  functionsVersion,
  requiresAuth: false,
  appBaseUrl: appBaseUrl || undefined
});

export const base44 = withOfflineEntities(remoteBase44);
