import esClient from '../utils/elasticsearch.js';
import { logger } from '../utils/logger.js';
import { ElasticsearchError, IndexNotFoundError } from '../utils/errors.js';

export class IndexManager {
  constructor(indexConfig) {
    this.indexConfig = indexConfig;
    this.indexName = indexConfig.indexName;
  }

  /**
   * Create index with mappings and settings
   */
  async createIndex() {
    try {
      const exists = await esClient.indices.exists({ index: this.indexName });
      
      if (exists) {
        logger.info(`Index ${this.indexName} already exists`);
        return { created: false, message: 'Index already exists' };
      }

      await esClient.indices.create({
        index: this.indexName,
        body: {
          settings: this.indexConfig.settings,
          mappings: this.indexConfig.mappings,
        },
      });

      logger.info(`Index ${this.indexName} created successfully`);
      return { created: true, message: 'Index created successfully' };
    } catch (error) {
      logger.error(`Error creating index ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to create index ${this.indexName}`, error);
    }
  }

  /**
   * Delete index
   */
  async deleteIndex() {
    try {
      const exists = await esClient.indices.exists({ index: this.indexName });
      
      if (!exists) {
        throw new IndexNotFoundError(this.indexName);
      }

      await esClient.indices.delete({ index: this.indexName });
      logger.info(`Index ${this.indexName} deleted successfully`);
      return { deleted: true, message: 'Index deleted successfully' };
    } catch (error) {
      if (error instanceof IndexNotFoundError) {
        throw error;
      }
      logger.error(`Error deleting index ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to delete index ${this.indexName}`, error);
    }
  }

  /**
   * Check if index exists
   */
  async indexExists() {
    try {
      return await esClient.indices.exists({ index: this.indexName });
    } catch (error) {
      logger.error(`Error checking index existence ${this.indexName}:`, error);
      return false;
    }
  }

  /**
   * Get index mapping
   */
  async getMapping() {
    try {
      const exists = await esClient.indices.exists({ index: this.indexName });
      if (!exists) {
        throw new IndexNotFoundError(this.indexName);
      }

      const response = await esClient.indices.getMapping({ index: this.indexName });
      return response[this.indexName];
    } catch (error) {
      if (error instanceof IndexNotFoundError) {
        throw error;
      }
      logger.error(`Error getting mapping for ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to get mapping for ${this.indexName}`, error);
    }
  }

  /**
   * Update index settings
   */
  async updateSettings(settings) {
    try {
      const exists = await esClient.indices.exists({ index: this.indexName });
      if (!exists) {
        throw new IndexNotFoundError(this.indexName);
      }

      await esClient.indices.putSettings({
        index: this.indexName,
        body: { settings },
      });

      logger.info(`Settings updated for index ${this.indexName}`);
      return { updated: true, message: 'Settings updated successfully' };
    } catch (error) {
      if (error instanceof IndexNotFoundError) {
        throw error;
      }
      logger.error(`Error updating settings for ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to update settings for ${this.indexName}`, error);
    }
  }

  /**
   * Reindex data from source to destination
   */
  async reindex(sourceIndex, waitForCompletion = true) {
    try {
      const response = await esClient.reindex({
        body: {
          source: { index: sourceIndex },
          dest: { index: this.indexName },
        },
        wait_for_completion: waitForCompletion,
      });

      logger.info(`Reindexing from ${sourceIndex} to ${this.indexName} completed`);
      return response;
    } catch (error) {
      logger.error(`Error reindexing to ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to reindex to ${this.indexName}`, error);
    }
  }
}

