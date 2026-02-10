import esClient from '../utils/elasticsearch.js';
import { logger } from '../utils/logger.js';
import { ElasticsearchError, IndexNotFoundError } from '../utils/errors.js';
import { QueryBuilder } from './QueryBuilder.js';
import { getIndexConfig } from '../mappings/index.js';

export class SearchService {
  constructor(indexName) {
    this.indexName = indexName;
    this.indexConfig = getIndexConfig(indexName);
    this.queryBuilder = new QueryBuilder(this.indexConfig);
  }

  /**
   * Perform search with all features
   */
  async search({
    query = null,
    filters = {},
    fuzzy = false,
    autocomplete = false,
    autocompleteField = null,
    sortBy = null,
    sortOrder = 'desc',
    page = 1,
    size = 10,
    highlight = true,
    includeSuggestions = false,
  }) {
    try {
      // Check if index exists
      const exists = await esClient.indices.exists({ index: this.indexName });
      if (!exists) {
        throw new IndexNotFoundError(this.indexName);
      }

      // Build query
      const searchQuery = this.queryBuilder.buildSearchQuery({
        query,
        filters,
        fuzzy,
        autocomplete,
        autocompleteField,
      });

      // Build sort
      const sort = this.queryBuilder.buildSort(sortBy, sortOrder);

      // Build pagination
      const pagination = this.queryBuilder.buildPagination(page, size);

      // Build request body
      const body = {
        query: searchQuery,
        sort,
        ...pagination,
      };

      // Add highlighting
      if (highlight && query) {
        body.highlight = this.queryBuilder.buildHighlight();
      }

      // Note: Suggestions are not added via aggregations (text/autocomplete fields
      // don't support terms agg). Use GET /search/:index/autocomplete for suggestions.

      // Execute search
      const response = await esClient.search({
        index: this.indexName,
        body,
      });

      // Format response
      return this.formatSearchResponse(response, page, size);
    } catch (error) {
      if (error instanceof IndexNotFoundError) {
        throw error;
      }
      logger.error(`Error searching in ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to search in ${this.indexName}`, error);
    }
  }

  /**
   * Format search response
   */
  formatSearchResponse(response, page, size) {
    const hits = response.hits.hits.map((hit) => {
      const item = {
        id: hit._id,
        ...hit._source,
      };

      if (hit.highlight) {
        item.highlight = hit.highlight;
      }

      return item;
    });

    const total = response.hits.total.value || response.hits.total;
    const totalPages = Math.ceil(total / size);

    const result = {
      data: hits,
      pagination: {
        page: parseInt(page, 10),
        size: parseInt(size, 10),
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
      meta: {
        took: response.took,
        timed_out: response.timed_out,
      },
    };

    // Add suggestions if available
    if (response.aggregations?.suggestions) {
      result.suggestions = response.aggregations.suggestions.buckets.map(
        (bucket) => bucket.key
      );
    }

    return result;
  }

  /**
   * Get autocomplete suggestions.
   * Uses match_phrase_prefix on the main text field to avoid touching the
   * .autocomplete subfield (which would require fielddata).
   */
  async autocomplete(query, field = null, size = 10) {
    try {
      const exists = await esClient.indices.exists({ index: this.indexName });
      if (!exists) {
        throw new IndexNotFoundError(this.indexName);
      }

      const searchField = field || this.indexConfig.searchableFields[0];

      const response = await esClient.search({
        index: this.indexName,
        body: {
          size: Math.min(size, 50),
          _source: [searchField],
          query: {
            match_phrase_prefix: {
              [searchField]: {
                query,
                max_expansions: 50,
              },
            },
          },
        },
      });

      // Extract unique suggestion values from hits
      const seen = new Set();
      const suggestions = [];
      for (const hit of response.hits.hits) {
        const value = hit._source?.[searchField];
        if (value != null && typeof value === 'string' && !seen.has(value)) {
          seen.add(value);
          suggestions.push({ text: value, count: 1 });
          if (suggestions.length >= size) break;
        }
      }

      return { suggestions };
    } catch (error) {
      if (error instanceof IndexNotFoundError) {
        throw error;
      }
      logger.error(`Error getting autocomplete for ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to get autocomplete for ${this.indexName}`, error);
    }
  }

  /**
   * Get aggregations/facets for filters
   */
  async getAggregations(filters = {}) {
    try {
      const exists = await esClient.indices.exists({ index: this.indexName });
      if (!exists) {
        throw new IndexNotFoundError(this.indexName);
      }

      const filterQuery = this.queryBuilder.buildFilterQuery(filters);

      const aggs = {};
      this.indexConfig.filterableFields.forEach((field) => {
        aggs[field] = {
          terms: {
            field,
            size: 100,
          },
        };
      });

      const response = await esClient.search({
        index: this.indexName,
        body: {
          size: 0,
          query: filterQuery,
          aggs,
        },
      });

      const aggregations = {};
      Object.keys(aggs).forEach((field) => {
        aggregations[field] = response.aggregations[field].buckets.map((bucket) => ({
          key: bucket.key,
          count: bucket.doc_count,
        }));
      });

      return { aggregations };
    } catch (error) {
      if (error instanceof IndexNotFoundError) {
        throw error;
      }
      logger.error(`Error getting aggregations for ${this.indexName}:`, error);
      throw new ElasticsearchError(`Failed to get aggregations for ${this.indexName}`, error);
    }
  }
}

