import { IndexManager } from '../indices/IndexManager.js';
import { DocumentManager } from '../indices/DocumentManager.js';
import { getIndexConfig } from '../mappings/index.js';
import { logger } from '../utils/logger.js';
import { ElasticsearchError } from '../utils/errors.js';

class ReindexService {
  /**
   * Reindex from one Elasticsearch index to another
   */
  async reindexFromIndex(sourceIndex, targetIndex, waitForCompletion = false) {
    try {
      const targetConfig = getIndexConfig(targetIndex);
      const indexManager = new IndexManager(targetConfig);

      // Create target index if it doesn't exist
      const exists = await indexManager.indexExists();
      if (!exists) {
        await indexManager.createIndex();
      }

      // Perform reindex
      const result = await indexManager.reindex(sourceIndex, waitForCompletion);

      return {
        taskId: result.task,
        completed: waitForCompletion,
        sourceIndex,
        targetIndex,
      };
    } catch (error) {
      logger.error(`Error reindexing from ${sourceIndex} to ${targetIndex}:`, error);
      throw new ElasticsearchError('Failed to reindex', error);
    }
  }

  /**
   * Reindex from database (placeholder - implement based on your DB)
   * This is a template that should be customized based on your database
   */
  async reindexFromDatabase(indexName, waitForCompletion = false) {
    try {
      const indexConfig = getIndexConfig(indexName);
      const indexManager = new IndexManager(indexConfig);
      const documentManager = new DocumentManager(indexName);

      // Create index if it doesn't exist
      const exists = await indexManager.indexExists();
      if (!exists) {
        await indexManager.createIndex();
      }

      // TODO: Implement database fetching logic here
      // Example:
      // const documents = await db.fetchAll(indexName);
      // await documentManager.bulkIndex(documents);

      logger.warn(`Reindexing from database for ${indexName} - not implemented. Please implement based on your database.`);

      return {
        message: 'Reindexing from database not implemented. Please implement based on your database.',
        indexName,
      };
    } catch (error) {
      logger.error(`Error reindexing from database for ${indexName}:`, error);
      throw new ElasticsearchError('Failed to reindex from database', error);
    }
  }

}

export const reindexService = new ReindexService();

