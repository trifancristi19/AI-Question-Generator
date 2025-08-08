import { envConfig } from './env.config';

export const azureStorageConfig = {
  connectionString: envConfig.azure.connectionString,
  containerName: envConfig.azure.containerName,
};
