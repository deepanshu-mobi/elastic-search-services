// Central registry for all index configurations
// Only JSON (.json) config files are supported

import { loadConfigsFromDirectory } from './configLoader.js';

// Load all JSON configurations from json/ directory
export const indexConfigs = loadConfigsFromDirectory('json');

/**
 * Get index configuration by name
 * @param {string} indexName - Name of the index
 * @returns {object} Index configuration
 */
export const getIndexConfig = (indexName) => {
  const config = indexConfigs[indexName];
  if (!config) {
    throw new Error(`Index configuration for '${indexName}' not found`);
  }
  return config;
};

/**
 * Get all registered index names
 * @returns {string[]} Array of index names
 */
export const getAllIndexNames = () => Object.keys(indexConfigs);

/**
 * Register a new index configuration programmatically
 * @param {string} indexName - Name of the index
 * @param {object} config - Index configuration object
 */
export const registerIndexConfig = (indexName, config) => {
  if (!config.indexName) {
    config.indexName = indexName;
  }
  indexConfigs[indexName] = config;
};

