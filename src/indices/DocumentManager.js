import esClient from '../utils/elasticsearch.js';
import { logger } from '../utils/logger.js';
import { ElasticsearchError, DocumentNotFoundError, IndexNotFoundError } from '../utils/errors.js';

export class DocumentManager {
  constructor(indexName) {
    this.indexName = indexName;
  }

  /**
   * Index a single document
   */
  async indexDocument(document, id = null) {
    try {
      const params = {
        index: this.indexName,
        body: document,
      };

      if (id) {
        params.id = id;
      }

      const response = await esClient.index(params);
      
      // Refresh to make document immediately searchable
      await esClient.indices.refresh({ index: this.indexName });
      
      logger.debug(`Document indexed in ${this.indexName}:`, response._id);
      return {
        id: response._id,
        index: response._index,
        result: response.result,
      };
    } catch (error) {
      logger.error(`Error indexing document in ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to index document in ${this.indexName}`, error);
    }
  }

  /**
   * Update a document
   */
  async updateDocument(id, document) {
    try {
      const response = await esClient.update({
        index: this.indexName,
        id,
        body: {
          doc: document,
        },
        refresh: true,
      });

      logger.debug(`Document updated in ${this.indexName}:`, id);
      return {
        id: response._id,
        index: response._index,
        result: response.result,
      };
    } catch (error) {
      if (error.meta?.statusCode === 404) {
        throw new DocumentNotFoundError(id, this.indexName);
      }
      logger.error(`Error updating document ${id} in ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to update document in ${this.indexName}`, error);
    }
  }

  /**
   * Delete a document
   */
  async deleteDocument(id) {
    try {
      const response = await esClient.delete({
        index: this.indexName,
        id,
        refresh: true,
      });

      logger.debug(`Document deleted from ${this.indexName}:`, id);
      return {
        id: response._id,
        index: response._index,
        result: response.result,
      };
    } catch (error) {
      if (error.meta?.statusCode === 404) {
        throw new DocumentNotFoundError(id, this.indexName);
      }
      logger.error(`Error deleting document ${id} from ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to delete document from ${this.indexName}`, error);
    }
  }

  /**
   * Get a document by ID
   */
  async getDocument(id) {
    try {
      const response = await esClient.get({
        index: this.indexName,
        id,
      });

      return {
        id: response._id,
        ...response._source,
      };
    } catch (error) {
      if (error.meta?.statusCode === 404) {
        throw new DocumentNotFoundError(id, this.indexName);
      }
      logger.error(`Error getting document ${id} from ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to get document from ${this.indexName}`, error);
    }
  }

  /**
   * Bulk index documents
   */
  async bulkIndex(documents, idField = 'id') {
    try {
      const body = documents.flatMap((doc) => {
        const id = doc[idField];
        return [
          { index: { _index: this.indexName, _id: id } },
          doc,
        ];
      });

      const response = await esClient.bulk({
        refresh: true,
        body,
      });

      if (response.errors) {
        const erroredDocuments = [];
        response.items.forEach((action, i) => {
          const operation = Object.keys(action)[0];
          if (action[operation].error) {
            erroredDocuments.push({
              document: documents[i],
              error: action[operation].error,
            });
          }
        });
        logger.warn(`Some documents failed to index in ${this.indexName}:`, erroredDocuments);
      }

      await esClient.indices.refresh({ index: this.indexName });
      
      logger.info(`Bulk indexed ${documents.length} documents in ${this.indexName}`);
      return {
        total: documents.length,
        successful: response.items.filter((item) => !item.index?.error).length,
        failed: response.items.filter((item) => item.index?.error).length,
        errors: response.errors ? response.items.filter((item) => item.index?.error) : [],
      };
    } catch (error) {
      logger.error(`Error bulk indexing in ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to bulk index in ${this.indexName}`, error);
    }
  }

  /**
   * Bulk update documents
   */
  async bulkUpdate(updates) {
    try {
      const body = updates.flatMap(({ id, doc }) => [
        { update: { _index: this.indexName, _id: id } },
        { doc },
      ]);

      const response = await esClient.bulk({
        refresh: true,
        body,
      });

      if (response.errors) {
        logger.warn(`Some documents failed to update in ${this.indexName}`);
      }

      await esClient.indices.refresh({ index: this.indexName });
      
      logger.info(`Bulk updated ${updates.length} documents in ${this.indexName}`);
      return {
        total: updates.length,
        successful: response.items.filter((item) => !item.update?.error).length,
        failed: response.items.filter((item) => item.update?.error).length,
      };
    } catch (error) {
      logger.error(`Error bulk updating in ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to bulk update in ${this.indexName}`, error);
    }
  }

  /**
   * Bulk delete documents
   */
  async bulkDelete(ids) {
    try {
      const body = ids.map((id) => ({
        delete: { _index: this.indexName, _id: id },
      }));

      const response = await esClient.bulk({
        refresh: true,
        body,
      });

      if (response.errors) {
        logger.warn(`Some documents failed to delete from ${this.indexName}`);
      }

      await esClient.indices.refresh({ index: this.indexName });
      
      logger.info(`Bulk deleted ${ids.length} documents from ${this.indexName}`);
      return {
        total: ids.length,
        successful: response.items.filter((item) => !item.delete?.error).length,
        failed: response.items.filter((item) => item.delete?.error).length,
      };
    } catch (error) {
      logger.error(`Error bulk deleting from ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to bulk delete from ${this.indexName}`, error);
    }
  }
}

