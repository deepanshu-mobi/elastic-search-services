import express from 'express';
import * as searchController from '../controllers/searchController.js';
import * as indexController from '../controllers/indexController.js';
import * as syncController from '../controllers/syncController.js';
import { success } from '../utils/response.js';

const router = express.Router();

// Search routes
router.get('/search/:index', searchController.search);
router.get('/search/:index/autocomplete', searchController.autocomplete);
router.get('/search/:index/aggregations', searchController.aggregations);

// Index management routes
router.get('/indices', indexController.listIndexes);
router.post('/indices/:index', indexController.createIndex);
router.delete('/indices/:index', indexController.deleteIndex);
router.get('/indices/:index/mapping', indexController.getIndexMapping);

// Document routes
router.post('/indices/:index/documents', indexController.indexDocument);
router.get('/indices/:index/documents/:id', indexController.getDocument);
router.put('/indices/:index/documents/:id', indexController.updateDocument);
router.delete('/indices/:index/documents/:id', indexController.deleteDocument);
router.post('/indices/:index/documents/bulk', indexController.bulkIndex);

// Sync routes
router.post('/sync/:index', syncController.syncDocument);
router.post('/sync/:index/bulk', syncController.bulkSync);
router.post('/sync/:index/reindex', syncController.reindex);
router.get('/sync/status/:jobId', syncController.getSyncStatus);

// Health check
router.get('/health', (req, res) => {
  success(res, { status: 'ok', service: 'search-service' }, { message: 'OK' });
});

export default router;

