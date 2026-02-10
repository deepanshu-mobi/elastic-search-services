import { createQueue, createWorker } from '../utils/redis.js';
import { DocumentManager } from '../indices/DocumentManager.js';
import { logger } from '../utils/logger.js';

export const syncQueue = createQueue('sync-queue');

// Create worker to process sync jobs (single-doc and bulk)
export const syncWorker = createWorker('sync-queue', async (job) => {
  const jobName = job.name;

  // Bulk sync: index many documents in one job
  if (jobName === 'bulk-sync') {
    const { index, documents } = job.data;
    logger.info(`Processing bulk sync for ${index}`, { count: documents?.length });

    const documentManager = new DocumentManager(index);
    const result = await documentManager.bulkIndex(documents, 'id');

    logger.info(`Bulk sync completed for ${index}`, { successful: result.successful, failed: result.failed });
    return { success: true, ...result };
  }

  // Single-document sync
  const { index, operation, document, id } = job.data;

  logger.info(`Processing sync job: ${operation} for ${index}`, { id });

  const documentManager = new DocumentManager(index);

  try {
    switch (operation) {
      case 'create':
        await documentManager.indexDocument(document, id);
        break;
      case 'update':
        if (!id) {
          throw new Error('ID is required for update operation');
        }
        await documentManager.updateDocument(id, document);
        break;
      case 'delete':
        if (!id) {
          throw new Error('ID is required for delete operation');
        }
        await documentManager.deleteDocument(id);
        break;
      default:
        throw new Error(`Unknown operation: ${operation}`);
    }

    logger.info(`Sync job completed: ${operation} for ${index}`, { id });
    return { success: true, operation, index, id };
  } catch (error) {
    logger.error(`Sync job failed: ${operation} for ${index}`, { id, error: error.message });
    throw error;
  }
});

