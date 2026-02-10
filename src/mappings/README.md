# Index Configuration

This directory contains index configurations for all searchable entities. The system uses **JSON (.json)** configuration files only.

## Configuration Logic Location

The configuration loading logic is located in:
- **`index.js`** - Main registry that loads all JSON configurations
- **`configLoader.js`** - Utility functions for loading and validating JSON config files

## File Structure

```
mappings/
 ├── index.js              # Main registry (loads all JSON configs)
 ├── configLoader.js       # JSON config loader utilities
 └── json/                 # JSON config files directory
     ├── users.json
     ├── products.json
     ├── users.json.example
     └── products.json.example
```

## How It Works

1. **JSON configs** are automatically loaded from the `json/` directory on service startup
2. All `.json` files in the `json/` directory are scanned and loaded
3. Configurations are validated for required fields
4. Invalid configs are skipped with error logging
5. All valid configs are merged into a single `indexConfigs` object

## Configuration Format

### Required Fields

- `indexName` (string) - Name of the Elasticsearch index
- `settings` (object) - Elasticsearch index settings
- `mappings` (object) - Field mappings with properties
- `searchableFields` (array) - Fields searchable via full-text search
- `filterableFields` (array) - Fields usable for filtering
- `sortableFields` (array) - Fields usable for sorting

### Optional Fields

- `boostFields` (object) - Field boost values for relevance scoring

## Adding a New Configuration

### Method 1: JSON File (Easiest)

1. Create a `.json` file in the `json/` directory
2. Follow the structure of `users.json.example` or `products.json.example`
3. Restart the service - the config will be automatically loaded

### Method 2: JavaScript File

1. Create a `.js` file in this directory
2. Export a configuration object
3. Import and register it in `index.js`

## Example JSON Configuration

```json
{
  "indexName": "orders",
  "settings": {
    "number_of_shards": 1,
    "number_of_replicas": 0
  },
  "mappings": {
    "properties": {
      "id": { "type": "keyword" },
      "name": { "type": "text" }
    }
  },
  "searchableFields": ["name"],
  "filterableFields": ["status"],
  "sortableFields": ["name.keyword", "createdAt"]
}
```

## Validation

The `configLoader.js` validates that all required fields are present when loading JSON configurations. Invalid configs will be skipped with an error logged.

