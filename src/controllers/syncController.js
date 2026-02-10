import { syncQueue } from '../sync/queue.js';
import { ValidationError } from '../utils/errors.js';
import { getAllIndexNames } from '../mappings/index.js';
import { reindexService } from '../sync/reindexService.js';
import { success } from '../utils/response.js';

export const syncDocument = async (req, res, next) => {
  try {
    const { index } = req.params;
    const { operation, document, id } = req.body;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    if (!['create', 'update', 'delete'].includes(operation)) {
      throw new ValidationError('Operation must be one of: create, update, delete');
    }

    // Add job to queue
    const job = await syncQueue.add('sync-document', {
      index,
      operation,
      document,
      id,
    });

    success(res, { jobId: job.id }, { message: 'Sync job queued', statusCode: 202 });
  } catch (error) {
    next(error);
  }
};

/**
 * Bulk sync: queue a job to index many documents (e.g. from DB).
 * Uses Redis queue; worker runs Elasticsearch bulk API. Each document must have an "id" field.
 */
export const bulkSync = async (req, res, next) => {
  try {
    const { index } = req.params;
    const { documents } = req.body;

    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    if (!Array.isArray(documents) || documents.length === 0) {
      throw new ValidationError('documents array is required and must not be empty');
    }

    const job = await syncQueue.add('bulk-sync', { index, documents });

    success(res, { jobId: job.id, documentCount: documents.length }, { message: 'Bulk sync job queued', statusCode: 202 });
  } catch (error) {
    next(error);
  }
};

export const reindex = async (req, res, next) => {
  try {
    const { index } = req.params;
    const { sourceIndex, waitForCompletion = false } = req.body;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    // If sourceIndex is provided, reindex from that index
    // Otherwise, trigger a full reindex from the database
    if (sourceIndex) {
      const result = await reindexService.reindexFromIndex(sourceIndex, index, waitForCompletion);
      success(res, result, { message: 'Reindexing started' });
    } else {
      const result = await reindexService.reindexFromDatabase(index, waitForCompletion);
      success(res, result, { message: 'Reindexing from database started' });
    }
  } catch (error) {
    next(error);
  }
};

export const getSyncStatus = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    const job = await syncQueue.getJob(jobId);
    if (!job) {
      throw new ValidationError(`Job ${jobId} not found`);
    }

    const state = await job.getState();
    const progress = job.progress;

    success(res, { jobId, state, progress, data: job.data });
  } catch (error) {
    next(error);
  }
};

