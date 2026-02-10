import { Client } from '@elastic/elasticsearch';
import { config } from '../config/index.js';
import { logger } from './logger.js';

const clientConfig = {
  node: config.elasticsearch.node,
};

if (config.elasticsearch.username && config.elasticsearch.password) {
  clientConfig.auth = {
    username: config.elasticsearch.username,
    password: config.elasticsearch.password,
  };
}

export const esClient = new Client(clientConfig);

// Test connection
esClient.ping()
  .then(() => logger.info('Connected to Elasticsearch'))
  .catch((err) => logger.error('Elasticsearch connection error:', err));

export default esClient;

