import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Load index configuration from a JSON file
 * @param {string} configPath - Path to the JSON config file
 * @returns {object} Index configuration object
 */
export function loadConfigFromJSON(configPath) {
  try {
    const fullPath = path.resolve(__dirname, configPath);
    const fileContent = fs.readFileSync(fullPath, 'utf8');
    const config = JSON.parse(fileContent);

    // Validate required fields
    validateConfig(config);

    return config;
  } catch (error) {
    logger.error(`Error loading config from JSON file ${configPath}:`, error);
    throw new Error(`Failed to load config from ${configPath}: ${error.message}`);
  }
}

/**
 * Load all JSON config files from a directory
 * @param {string} directory - Directory path relative to mappings folder
 * @returns {object} Object with indexName as key and config as value
 */
export function loadConfigsFromDirectory(directory = 'json') {
  const configs = {};
  const fullPath = path.resolve(__dirname, directory);

  try {
    if (!fs.existsSync(fullPath)) {
      logger.warn(`Config directory ${fullPath} does not exist`);
      return configs;
    }

    const files = fs.readdirSync(fullPath);
    const jsonFiles = files.filter((file) => 
      file.endsWith('.json') && !file.endsWith('.example.json') && !file.includes('.example')
    );

    for (const file of jsonFiles) {
      try {
        const configPath = path.join(directory, file);
        const config = loadConfigFromJSON(configPath);
        const indexName = config.indexName || path.basename(file, '.json');
        configs[indexName] = config;
        logger.info(`Loaded config for index: ${indexName} from ${file}`);
      } catch (error) {
        logger.error(`Failed to load config from ${file}:`, error);
        // Continue loading other files
      }
    }
  } catch (error) {
    logger.error(`Error loading configs from directory ${directory}:`, error);
  }

  return configs;
}

/**
 * Validate index configuration structure
 * @param {object} config - Configuration object to validate
 */
function validateConfig(config) {
  const requiredFields = ['indexName', 'mappings', 'searchableFields', 'filterableFields', 'sortableFields'];

  for (const field of requiredFields) {
    if (!config[field]) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  if (!config.mappings.properties) {
    throw new Error('mappings.properties is required');
  }

  if (!Array.isArray(config.searchableFields)) {
    throw new Error('searchableFields must be an array');
  }

  if (!Array.isArray(config.filterableFields)) {
    throw new Error('filterableFields must be an array');
  }

  if (!Array.isArray(config.sortableFields)) {
    throw new Error('sortableFields must be an array');
  }
}

/**
 * Load configuration from JSON file
 * Only JSON format is supported
 */
export function loadConfig(configPath) {
  if (!configPath.endsWith('.json')) {
    throw new Error('Only JSON config files are supported');
  }
  
  const fullPath = path.resolve(__dirname, configPath);
  
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Config file not found: ${configPath}`);
  }
  
  return loadConfigFromJSON(configPath);
}

