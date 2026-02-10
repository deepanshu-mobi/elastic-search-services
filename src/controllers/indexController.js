import { IndexManager } from '../indices/IndexManager.js';
import { DocumentManager } from '../indices/DocumentManager.js';
import { getIndexConfig, getAllIndexNames } from '../mappings/index.js';
import { ValidationError } from '../utils/errors.js';
import { success, successWithData } from '../utils/response.js';

export const createIndex = async (req, res, next) => {
  try {
    const { index } = req.params;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    const indexConfig = getIndexConfig(index);
    const indexManager = new IndexManager(indexConfig);
    const result = await indexManager.createIndex();

    success(res, result, { message: result.created ? 'Index created' : 'Index already exists', statusCode: result.created ? 201 : 200 });
  } catch (error) {
    next(error);
  }
};

export const deleteIndex = async (req, res, next) => {
  try {
    const { index } = req.params;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    const indexConfig = getIndexConfig(index);
    const indexManager = new IndexManager(indexConfig);
    const result = await indexManager.deleteIndex();

    success(res, result, { message: 'Index deleted' });
  } catch (error) {
    next(error);
  }
};

export const getIndexMapping = async (req, res, next) => {
  try {
    const { index } = req.params;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    const indexConfig = getIndexConfig(index);
    const indexManager = new IndexManager(indexConfig);
    const mapping = await indexManager.getMapping();

    success(res, { index, mapping });
  } catch (error) {
    next(error);
  }
};

export const listIndexes = async (req, res, next) => {
  try {
    const indexes = getAllIndexNames();
    success(res, { indexes });
  } catch (error) {
    next(error);
  }
};

export const indexDocument = async (req, res, next) => {
  try {
    const { index } = req.params;
    const { id, ...document } = req.body;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    if (!document || Object.keys(document).length === 0) {
      throw new ValidationError('Document body is required');
    }

    const documentManager = new DocumentManager(index);
    const result = await documentManager.indexDocument(document, id);

    success(res, result, { message: 'Document indexed', statusCode: 201 });
  } catch (error) {
    next(error);
  }
};

export const updateDocument = async (req, res, next) => {
  try {
    const { index, id } = req.params;
    const document = req.body;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    if (!document || Object.keys(document).length === 0) {
      throw new ValidationError('Document body is required');
    }

    const documentManager = new DocumentManager(index);
    const result = await documentManager.updateDocument(id, document);

    success(res, result, { message: 'Document updated' });
  } catch (error) {
    next(error);
  }
};

export const deleteDocument = async (req, res, next) => {
  try {
    const { index, id } = req.params;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    const documentManager = new DocumentManager(index);
    const result = await documentManager.deleteDocument(id);

    success(res, result, { message: 'Document deleted' });
  } catch (error) {
    next(error);
  }
};

export const getDocument = async (req, res, next) => {
  try {
    const { index, id } = req.params;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    const documentManager = new DocumentManager(index);
    const document = await documentManager.getDocument(id);

    success(res, document);
  } catch (error) {
    next(error);
  }
};

export const bulkIndex = async (req, res, next) => {
  try {
    const { index } = req.params;
    const { documents, idField = 'id' } = req.body;

    // Validate index
    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    if (!Array.isArray(documents) || documents.length === 0) {
      throw new ValidationError('documents array is required and must not be empty');
    }

    const documentManager = new DocumentManager(index);
    const result = await documentManager.bulkIndex(documents, idField);

    success(res, result, { message: 'Documents indexed', statusCode: 201 });
  } catch (error) {
    next(error);
  }
};

export const bulkUpdate = async (req, res, next) => {
  try {
    const { index } = req.params;
    const { updates } = req.body;

    const validIndexes = getAllIndexNames();
    if (!validIndexes.includes(index)) {
      throw new ValidationError(`Invalid index: ${index}. Valid indexes: ${validIndexes.join(', ')}`);
    }

    if (!Array.isArray(updates) || updates.length === 0) {
      throw new ValidationError('updates array is required and must not be empty. Each item: { id, doc }');
    }

    const documentManager = new DocumentManager(index);
    const result = await documentManager.bulkUpdate(updates);

    success(res, result, { message: 'Documents updated' });
  } catch (error) {
    next(error);
  }
};

