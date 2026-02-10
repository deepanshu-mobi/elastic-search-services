export class SearchServiceError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'SearchServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class IndexNotFoundError extends SearchServiceError {
  constructor(indexName) {
    super(`Index ${indexName} not found`, 404, 'INDEX_NOT_FOUND');
    this.indexName = indexName;
  }
}

export class DocumentNotFoundError extends SearchServiceError {
  constructor(documentId, indexName) {
    super(`Document ${documentId} not found in index ${indexName}`, 404, 'DOCUMENT_NOT_FOUND');
    this.documentId = documentId;
    this.indexName = indexName;
  }
}

export class ValidationError extends SearchServiceError {
  constructor(message, errors = []) {
    super(message, 400, 'VALIDATION_ERROR');
    this.errors = errors;
  }
}

export class ElasticsearchError extends SearchServiceError {
  constructor(message, originalError) {
    super(message, 500, 'ELASTICSEARCH_ERROR');
    this.originalError = originalError;
  }
}

