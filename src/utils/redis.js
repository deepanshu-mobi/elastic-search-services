import { Queue, Worker } from 'bullmq';
import { config } from '../config/index.js';
import { logger } from './logger.js';

const connection = {
  host: config.redis.host,
  port: config.redis.port,
  ...(config.redis.password && { password: config.redis.password }),
};

export const createQueue = (queueName) => {
  return new Queue(queueName, { connection });
};

export const createWorker = (queueName, processor) => {
  const worker = new Worker(queueName, processor, { connection });
  
  worker.on('completed', (job) => {
    logger.info(`Job ${job.id} completed in queue ${queueName}`);
  });
  
  worker.on('failed', (job, err) => {
    logger.error(`Job ${job.id} failed in queue ${queueName}:`, err);
  });
  
  return worker;
};

