import { syncQueue } from './queue.js';
import { DocumentManager } from '../indices/DocumentManager.js';
import { logger } from '../utils/logger.js';

/**
 * Helper functions to queue sync jobs to Redis, or bulk sync to Elasticsearch
 * Use these functions from your application when documents are created/updated/deleted
 */
export class SyncHelper {
  /**
   * Bulk sync: index many documents to Elasticsearch in one go (e.g. after fetching from DB).
   * Each document must have an "id" field; that value is used as the Elasticsearch document _id.
   * @param {string} index - Index name
   * @param {Array<object>} documents - Array of documents to index (each with an "id" field)
   * @returns {Promise<object>} { total, successful, failed, errors? }
   */
  static async bulkSyncToIndex(index, documents) {
    if (!Array.isArray(documents) || documents.length === 0) {
      throw new Error('documents array is required and must not be empty');
    }
    const documentManager = new DocumentManager(index);
    const result = await documentManager.bulkIndex(documents, 'id');
    logger.info(`Bulk synced ${result.successful}/${result.total} documents to ${index}`);
    return result;
  }

  /**
   * Queue a document creation sync job
   * @param {string} index - Index name
   * @param {object} document - Document to index
   * @param {string} id - Document ID (optional, will use document.id if not provided)
   * @param {object} options - Job options (priority, delay, etc.)
   * @returns {Promise<object>} Job information
   */
  static async queueCreate(index, document, id = null, options = {}) {
    try {
      const documentId = id || document.id;
      if (!documentId) {
        throw new Error('Document ID is required');
      }

      const job = await syncQueue.add(
        'sync-document',
        {
          index,
          operation: 'create',
          document,
          id: documentId,
        },
        {
          priority: options.priority || 0,
          delay: options.delay || 0,
          attempts: options.attempts || 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          ...options,
        }
      );

      logger.debug(`Queued create sync job for ${index}`, { id: documentId, jobId: job.id });
      return { jobId: job.id, index, id: documentId };
    } catch (error) {
      logger.error(`Error queueing create sync for ${index}:`, error);
      throw error;
    }
  }

  /**
   * Queue a document update sync job
   * @param {string} index - Index name
   * @param {string} id - Document ID
   * @param {object} document - Updated document
   * @param {object} options - Job options
   * @returns {Promise<object>} Job information
   */
  static async queueUpdate(index, id, document, options = {}) {
    try {
      if (!id) {
        throw new Error('Document ID is required for update');
      }

      const job = await syncQueue.add(
        'sync-document',
        {
          index,
          operation: 'update',
          document,
          id,
        },
        {
          priority: options.priority || 0,
          delay: options.delay || 0,
          attempts: options.attempts || 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          ...options,
        }
      );

      logger.debug(`Queued update sync job for ${index}`, { id, jobId: job.id });
      return { jobId: job.id, index, id };
    } catch (error) {
      logger.error(`Error queueing update sync for ${index}:`, error);
      throw error;
    }
  }

  /**
   * Queue a document deletion sync job
   * @param {string} index - Index name
   * @param {string} id - Document ID
   * @param {object} options - Job options
   * @returns {Promise<object>} Job information
   */
  static async queueDelete(index, id, options = {}) {
    try {
      if (!id) {
        throw new Error('Document ID is required for delete');
      }

      const job = await syncQueue.add(
        'sync-document',
        {
          index,
          operation: 'delete',
          document: null,
          id,
        },
        {
          priority: options.priority || 0,
          delay: options.delay || 0,
          attempts: options.attempts || 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          ...options,
        }
      );

      logger.debug(`Queued delete sync job for ${index}`, { id, jobId: job.id });
      return { jobId: job.id, index, id };
    } catch (error) {
      logger.error(`Error queueing delete sync for ${index}:`, error);
      throw error;
    }
  }

  /**
   * Queue multiple sync jobs in bulk
   * @param {Array<object>} jobs - Array of job objects { index, operation, document, id, options? }
   * @returns {Promise<Array<object>>} Array of job information
   */
  static async queueBulk(jobs) {
    try {
      const jobPromises = jobs.map((job) => {
        const { index, operation, document, id, options = {} } = job;

        switch (operation) {
          case 'create':
            return this.queueCreate(index, document, id, options);
          case 'update':
            return this.queueUpdate(index, id, document, options);
          case 'delete':
            return this.queueDelete(index, id, options);
          default:
            throw new Error(`Unknown operation: ${operation}`);
        }
      });

      const results = await Promise.all(jobPromises);
      logger.info(`Queued ${results.length} sync jobs in bulk`);
      return results;
    } catch (error) {
      logger.error('Error queueing bulk sync jobs:', error);
      throw error;
    }
  }
}

