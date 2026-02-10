import { QueryBuilder } from '../QueryBuilder.js';

const mockIndexConfig = {
  searchableFields: ['name', 'email', 'description'],
  filterableFields: ['status', 'category', 'price', 'createdAt'],
  sortableFields: ['name.keyword', 'price', 'createdAt'],
  boostFields: {
    name: 2.0,
    email: 1.5,
  },
};

describe('QueryBuilder', () => {
  let queryBuilder;

  beforeEach(() => {
    queryBuilder = new QueryBuilder(mockIndexConfig);
  });

  describe('buildMultiMatchQuery', () => {
    it('should build a multi-match query with field boosting', () => {
      const query = queryBuilder.buildMultiMatchQuery('test query');
      
      expect(query.multi_match).toBeDefined();
      expect(query.multi_match.query).toBe('test query');
      expect(query.multi_match.fields).toContain('name^2');
      expect(query.multi_match.fields).toContain('email^1.5');
      expect(query.multi_match.fields).toContain('description^1');
    });

    it('should include fuzziness when fuzzy is true', () => {
      const query = queryBuilder.buildMultiMatchQuery('test', null, true);
      
      expect(query.multi_match.fuzziness).toBe('AUTO');
    });

    it('should not include fuzziness when fuzzy is false', () => {
      const query = queryBuilder.buildMultiMatchQuery('test', null, false);
      
      expect(query.multi_match.fuzziness).toBeUndefined();
    });
  });

  describe('buildFilterQuery', () => {
    it('should build match_all when no filters provided', () => {
      const query = queryBuilder.buildFilterQuery({});
      
      expect(query.match_all).toBeDefined();
    });

    it('should build term query for single value filter', () => {
      const query = queryBuilder.buildFilterQuery({ status: 'active' });
      
      expect(query.bool.must).toHaveLength(1);
      expect(query.bool.must[0].term).toBeDefined();
      expect(query.bool.must[0].term.status).toBe('active');
    });

    it('should build terms query for array value filter', () => {
      const query = queryBuilder.buildFilterQuery({ category: ['electronics', 'furniture'] });
      
      expect(query.bool.must).toHaveLength(1);
      expect(query.bool.must[0].terms).toBeDefined();
      expect(query.bool.must[0].terms.category).toEqual(['electronics', 'furniture']);
    });

    it('should build range query for range filter', () => {
      const query = queryBuilder.buildFilterQuery({ price: { gte: 10, lte: 100 } });
      
      expect(query.bool.must).toHaveLength(1);
      expect(query.bool.must[0].range).toBeDefined();
      expect(query.bool.must[0].range.price.gte).toBe(10);
      expect(query.bool.must[0].range.price.lte).toBe(100);
    });

    it('should ignore non-filterable fields', () => {
      const query = queryBuilder.buildFilterQuery({ invalidField: 'value' });
      
      expect(query.match_all).toBeDefined();
    });
  });

  describe('buildAutocompleteQuery', () => {
    it('should build autocomplete query with default field', () => {
      const query = queryBuilder.buildAutocompleteQuery('test');
      
      expect(query.match).toBeDefined();
      expect(query.match['name.autocomplete']).toBeDefined();
      expect(query.match['name.autocomplete'].analyzer).toBe('autocomplete_search');
    });

    it('should build autocomplete query with specified field', () => {
      const query = queryBuilder.buildAutocompleteQuery('test', 'email');
      
      expect(query.match['email.autocomplete']).toBeDefined();
    });
  });

  describe('buildSearchQuery', () => {
    it('should build complete search query with text search and filters', () => {
      const query = queryBuilder.buildSearchQuery({
        query: 'test',
        filters: { status: 'active' },
      });
      
      expect(query.bool.must).toHaveLength(1);
      expect(query.bool.filter).toHaveLength(1);
    });

    it('should build query with autocomplete', () => {
      const query = queryBuilder.buildSearchQuery({
        query: 'test',
        autocomplete: true,
      });
      
      expect(query.bool.must[0].match).toBeDefined();
    });

    it('should use match_all when no query provided', () => {
      const query = queryBuilder.buildSearchQuery({
        filters: { status: 'active' },
      });
      
      expect(query.bool.must[0].match_all).toBeDefined();
    });
  });

  describe('buildSort', () => {
    it('should return default sort by _score when no sortBy provided', () => {
      const sort = queryBuilder.buildSort();
      
      expect(sort[0]._score.order).toBe('desc');
    });

    it('should build sort with specified field and order', () => {
      const sort = queryBuilder.buildSort('price', 'asc');
      
      expect(sort[0].price.order).toBe('asc');
      expect(sort[1]._score.order).toBe('desc');
    });

    it('should return default sort for invalid sortable field', () => {
      const sort = queryBuilder.buildSort('invalidField', 'asc');
      
      expect(sort[0]._score.order).toBe('desc');
    });
  });

  describe('buildPagination', () => {
    it('should build pagination correctly', () => {
      const pagination = queryBuilder.buildPagination(2, 20);
      
      expect(pagination.from).toBe(20);
      expect(pagination.size).toBe(20);
    });

    it('should handle page 1 correctly', () => {
      const pagination = queryBuilder.buildPagination(1, 10);
      
      expect(pagination.from).toBe(0);
      expect(pagination.size).toBe(10);
    });

    it('should enforce max page size of 100', () => {
      const pagination = queryBuilder.buildPagination(1, 200);
      
      expect(pagination.size).toBe(100);
    });

    it('should enforce min page of 1', () => {
      const pagination = queryBuilder.buildPagination(0, 10);
      
      expect(pagination.from).toBe(0);
    });
  });

  describe('buildHighlight', () => {
    it('should build highlight for all searchable fields', () => {
      const highlight = queryBuilder.buildHighlight();
      
      expect(highlight.fields.name).toBeDefined();
      expect(highlight.fields.email).toBeDefined();
      expect(highlight.fields.description).toBeDefined();
      expect(highlight.pre_tags).toEqual(['<mark>']);
      expect(highlight.post_tags).toEqual(['</mark>']);
    });
  });
});

