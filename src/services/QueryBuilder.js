export class QueryBuilder {
  constructor(indexConfig) {
    this.indexConfig = indexConfig;
    this.searchableFields = indexConfig.searchableFields || [];
    this.filterableFields = indexConfig.filterableFields || [];
    this.sortableFields = indexConfig.sortableFields || [];
    this.boostFields = indexConfig.boostFields || {};
  }

  /**
   * Build multi-match query for full-text search
   */
  buildMultiMatchQuery(query, fields = null, fuzzy = false) {
    const searchFields = fields || this.searchableFields;
    
    // Apply field boosting
    const fieldsWithBoost = searchFields.map((field) => {
      const boost = this.boostFields[field] || 1.0;
      return `${field}^${boost}`;
    });

    const multiMatchQuery = {
      multi_match: {
        query,
        fields: fieldsWithBoost,
        type: 'best_fields',
        operator: 'and',
        fuzziness: fuzzy ? 'AUTO' : undefined,
      },
    };

    if (!fuzzy) {
      delete multiMatchQuery.multi_match.fuzziness;
    }

    return multiMatchQuery;
  }

  /**
   * Build filter query
   */
  buildFilterQuery(filters) {
    if (!filters || Object.keys(filters).length === 0) {
      return { match_all: {} };
    }

    const mustClauses = [];

    for (const [field, value] of Object.entries(filters)) {
      if (!this.filterableFields.includes(field)) {
        continue; // Skip non-filterable fields
      }

      if (Array.isArray(value)) {
        // Handle array values (e.g., tags: ['tag1', 'tag2'])
        mustClauses.push({
          terms: { [field]: value },
        });
      } else if (typeof value === 'object' && (value.gte || value.lte || value.gt || value.lt)) {
        // Handle range queries (e.g., price: { gte: 10, lte: 100 })
        mustClauses.push({
          range: { [field]: value },
        });
      } else {
        // Handle exact match
        mustClauses.push({
          term: { [field]: value },
        });
      }
    }

    return mustClauses.length > 0
      ? { bool: { must: mustClauses } }
      : { match_all: {} };
  }

  /**
   * Build autocomplete query
   */
  buildAutocompleteQuery(query, field = null) {
    const searchField = field || this.searchableFields[0];
    const autocompleteField = `${searchField}.autocomplete`;

    return {
      match: {
        [autocompleteField]: {
          query,
          analyzer: 'autocomplete_search',
        },
      },
    };
  }

  /**
   * Build complete search query
   */
  buildSearchQuery({
    query = null,
    filters = {},
    fuzzy = false,
    autocomplete = false,
    autocompleteField = null,
  }) {
    const boolQuery = {
      bool: {
        must: [],
        filter: [],
      },
    };

    // Add search query
    if (query && query.trim()) {
      if (autocomplete) {
        boolQuery.bool.must.push(this.buildAutocompleteQuery(query, autocompleteField));
      } else {
        boolQuery.bool.must.push(this.buildMultiMatchQuery(query, null, fuzzy));
      }
    } else {
      boolQuery.bool.must.push({ match_all: {} });
    }

    // Add filters
    const filterQuery = this.buildFilterQuery(filters);
    if (filterQuery.bool) {
      boolQuery.bool.filter.push(...filterQuery.bool.must);
    } else {
      boolQuery.bool.filter.push(filterQuery);
    }

    return boolQuery;
  }

  /**
   * Build sort configuration
   * Accepts "name" and maps to "name.keyword" when applicable (text fields use .keyword for sorting)
   */
  buildSort(sortBy = null, sortOrder = 'desc') {
    if (!sortBy) {
      return [{ _score: { order: 'desc' } }];
    }

    let sortField = sortBy;
    // If client sends "name" or "email" etc., use "name.keyword" when it's in sortableFields
    if (!this.sortableFields.includes(sortBy) && this.sortableFields.includes(`${sortBy}.keyword`)) {
      sortField = `${sortBy}.keyword`;
    } else if (!this.sortableFields.includes(sortBy)) {
      return [{ _score: { order: 'desc' } }];
    }

    return [
      { [sortField]: { order: sortOrder } },
      { _score: { order: 'desc' } }, // Secondary sort by relevance
    ];
  }

  /**
   * Build pagination
   */
  buildPagination(page = 1, size = 10) {
    const pageNum = Math.max(1, parseInt(page, 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(size, 10))); // Max 100 per page

    return {
      from: (pageNum - 1) * pageSize,
      size: pageSize,
    };
  }

  /**
   * Build highlight configuration
   */
  buildHighlight() {
    const highlightFields = {};
    
    this.searchableFields.forEach((field) => {
      highlightFields[field] = {
        fragment_size: 150,
        number_of_fragments: 3,
      };
    });

    return {
      fields: highlightFields,
      pre_tags: ['<mark>'],
      post_tags: ['</mark>'],
    };
  }

  /**
   * Build suggestion/autocomplete aggregation
   */
  buildSuggestions(query, field = null) {
    const searchField = field || this.searchableFields[0];
    const autocompleteField = `${searchField}.autocomplete`;

    return {
      suggestions: {
        terms: {
          field: autocompleteField,
          include: `${query}.*`,
          size: 10,
        },
      },
    };
  }
}

