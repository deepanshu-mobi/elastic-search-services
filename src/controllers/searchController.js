import { SearchService } from '../services/SearchService.js';
import { ValidationError } from '../utils/errors.js';
import { getAllIndexNames } from '../mappings/index.js';
import { successWithData } from '../utils/response.js';

export const search = async (req, res, next) => {
  try {
    const { index } = req.params;
    const {
      q: query,
      fuzzy,
      autocomplete,
      autocompleteField,
      sortBy,
      sortOrder = 'desc',
      page = 1,
      size = 10,
      highlight = 'true',
      suggestions = 'false',
      ...filters
    } = req.query;
    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    // Parse boolean query params
    const fuzzySearch = fuzzy === 'true';
    const autocompleteSearch = autocomplete === 'true';
    const highlightResults = highlight === 'true';
    const includeSuggestions = suggestions === 'true';

    // Parse filters (handle range queries)
    const parsedFilters = {};
    Object.entries(filters).forEach(([key, value]) => {
      if (value === undefined) return;
      const strValue = String(value);
      // Handle range queries (e.g., price_min, price_max)
      if (key.endsWith('_min') || key.endsWith('_max')) {
        const baseKey = key.replace(/_min$|_max$/, '');
        if (!parsedFilters[baseKey]) parsedFilters[baseKey] = {};
        if (key.endsWith('_min')) parsedFilters[baseKey].gte = parseFloat(strValue);
        else parsedFilters[baseKey].lte = parseFloat(strValue);
      } else if (strValue.includes(',')) {
        parsedFilters[key] = strValue.split(',').map((v) => v.trim());
      } else {
        parsedFilters[key] = strValue;
      }
    });

    const searchService = new SearchService(index);
    const results = await searchService.search({
      query,
      filters: parsedFilters,
      fuzzy: fuzzySearch,
      autocomplete: autocompleteSearch,
      autocompleteField,
      sortBy,
      sortOrder,
      page: parseInt(page, 10),
      size: parseInt(size, 10),
      highlight: highlightResults,
      includeSuggestions,
    });

    successWithData(res, results);
  } catch (error) {
    next(error);
  }
};

export const autocomplete = async (req, res, next) => {
  try {
    const { index } = req.params;
    const { q: query, field, size = 10 } = req.query;

    if (!query || query.trim().length < 2) {
      throw new ValidationError('Query must be at least 2 characters long');
    }

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    const searchService = new SearchService(index);
    const results = await searchService.autocomplete(query, field, parseInt(size, 10));

    successWithData(res, results);
  } catch (error) {
    next(error);
  }
};

export const aggregations = async (req, res, next) => {
  try {
    const { index } = req.params;
    const filters = req.query;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    const searchService = new SearchService(index);
    const results = await searchService.getAggregations(filters);

    successWithData(res, results);
  } catch (error) {
    next(error);
  }
};

