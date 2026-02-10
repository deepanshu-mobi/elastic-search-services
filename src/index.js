import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './utils/errorHandler.js';
import { successWithData } from './utils/response.js';
import routes from './routes/index.js';
import { syncWorker } from './sync/queue.js';

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    query: req.query,
    body: req.method !== 'GET' ? req.body : undefined,
  });
  next();
});

// Routes
app.use('/api', routes);

// Root route
app.get('/', (req, res) => {
  successWithData(res, {
    service: 'Search Service',
    version: '1.0.0',
    endpoints: {
      search: '/api/search/:index',
      indices: '/api/indices',
      documents: '/api/indices/:index/documents',
      sync: '/api/sync/:index',
      health: '/api/health',
    },
  });
});

// Error handling
app.use(errorHandler);

// Start server
const PORT = config.server.port;

app.listen(PORT, () => {
  logger.info(`Search Service running on port ${PORT}`);
  logger.info(`Environment: ${config.server.env}`);
  logger.info(`Elasticsearch: ${config.elasticsearch.node}`);
  logger.info(`Redis: ${config.redis.host}:${config.redis.port}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

export default app;

