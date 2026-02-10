# Search Service

A reusable and configurable search service using Node.js and Elasticsearch that can be integrated across multiple projects (users, products, orders, content, etc.).

## Features

- 🔍 **Full-text search** with field boosting
- 🔎 **Fuzzy search** to handle typos
- 🎯 **Advanced filtering** (status, category, date ranges, etc.)
- 📊 **Sorting** by any sortable field
- 📄 **Pagination** support
- 🔤 **Autocomplete/Suggestions** support
- 📦 **Bulk indexing** capabilities
- 🔄 **Redis-based sync queue** (asynchronous, reliable, scalable)
- 🏗️ **Generic, config-driven design** - add new entities without code duplication

## Architecture

```
search-service/
 ├── src/
 │   ├── controllers/      # REST API controllers
 │   ├── services/         # Business logic (SearchService, QueryBuilder)
 │   ├── indices/          # Index and Document managers
 │   ├── mappings/         # Index configurations (users, products, etc.)
 │   ├── sync/             # Sync strategies (queue, reindex)
 │   ├── utils/            # Utilities (logger, errors, ES client)
 │   ├── config/           # Configuration
 │   ├── routes/           # Express routes
 │   ├── scripts/          # Seed scripts
 │   └── index.js          # Main entry point
 ├── docker-compose.yml    # Elasticsearch, Kibana, Redis
 └── package.json
```

## API Response Format (Client-Side)

All APIs use a **common response shape** so the client can handle them consistently. `statusCode` is always the first key in the body.

**Success:**
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Optional short message",
  "data": { ... }
}
```
- `statusCode` – HTTP status (200, 201, etc.).
- `message` – optional; human-readable summary.
- `data` – payload (list, object, or primitive). Omitted if empty.

**Error:**
```json
{
  "statusCode": 400,
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description",
    "errors": []
  }
}
```
- `errors` – optional; present for validation errors (e.g. field-level list).

Check `statusCode` or `success`; then use `data` on success or `error` on failure.

## Prerequisites

- Node.js >= 18.0.0
- Docker and Docker Compose
- Redis (included in docker-compose.yml)

## Setup

### 1. Clone and Install

```bash
cd search-service
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory:

```env
PORT=3000
NODE_ENV=development
ELASTICSEARCH_NODE=http://localhost:9200
REDIS_HOST=localhost
REDIS_PORT=6379
LOG_LEVEL=info
```

### 3. Start Docker Services

```bash
docker-compose up -d
```

This will start:
- Elasticsearch on port 9200
- Kibana on port 5601
- Redis on port 6379

Wait for Elasticsearch to be healthy (check with `curl http://localhost:9200/_cluster/health`)

### 4. Seed Sample Data

```bash
npm run seed
```

This will create `users` and `products` indices with sample data.

### 5. Start the Service

```bash
npm start
# or for development with auto-reload
npm run dev
```

The service will be available at `http://localhost:3000`

## API Endpoints

### Search

#### Full-text Search
```http
GET /api/search/:index?q=query&page=1&size=10
```

**Query Parameters:**
- `q` - Search query (optional)
- `fuzzy` - Enable fuzzy search (`true`/`false`, default: `false`)
- `autocomplete` - Use autocomplete mode (`true`/`false`, default: `false`)
- `sortBy` - Field to sort by (must be in sortableFields)
- `sortOrder` - `asc` or `desc` (default: `desc`)
- `page` - Page number (default: 1)
- `size` - Results per page (default: 10, max: 100)
- `highlight` - Enable highlighting (`true`/`false`, default: `true`)
- `suggestions` - Include suggestions (`true`/`false`, default: `false`)
- Additional filters as query params (e.g., `status=active`, `category=electronics`)

**Examples:**
```bash
# Basic search
curl "http://localhost:3000/api/search/users?q=john"

# Search with filters
curl "http://localhost:3000/api/search/users?q=john&status=active&page=1"

# Fuzzy search
curl "http://localhost:3000/api/search/products?q=laptp&fuzzy=true"

# Search with sorting
curl "http://localhost:3000/api/search/products?q=laptop&sortBy=price&sortOrder=asc"

# Range filters
curl "http://localhost:3000/api/search/products?price_min=100&price_max=500"
```

#### Autocomplete
```http
GET /api/search/:index/autocomplete?q=query&field=name&size=10
```

**Example:**
```bash
curl "http://localhost:3000/api/search/users/autocomplete?q=jo&size=5"
```

#### Aggregations
```http
GET /api/search/:index/aggregations
```

**Example:**
```bash
curl "http://localhost:3000/api/search/products/aggregations"
```

### Index Management

#### List All Indices
```http
GET /api/indices
```

#### Create Index
```http
POST /api/indices/:index
```

#### Delete Index
```http
DELETE /api/indices/:index
```

#### Get Index Mapping
```http
GET /api/indices/:index/mapping
```

### Document Management

#### Index Document
```http
POST /api/indices/:index/documents
Content-Type: application/json

{
  "id": "optional-id",
  "name": "Document Name",
  ...
}
```

#### Get Document
```http
GET /api/indices/:index/documents/:id
```

#### Update Document
```http
PUT /api/indices/:index/documents/:id
Content-Type: application/json

{
  "name": "Updated Name",
  ...
}
```

#### Delete Document
```http
DELETE /api/indices/:index/documents/:id
```

#### Bulk Index
```http
POST /api/indices/:index/documents/bulk
Content-Type: application/json

{
  "documents": [
    { "id": "1", "name": "Item 1" },
    { "id": "2", "name": "Item 2" }
  ],
  "idField": "id"
}
```

### Sync

All sync operations use Redis queues for asynchronous processing. Use the `SyncHelper` class in your application code, or the REST API for external integrations.

#### Queue Sync Job (REST API)
```http
POST /api/sync/:index
Content-Type: application/json

{
  "operation": "create|update|delete",
  "document": { ... },
  "id": "document-id"
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/sync/users \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "create",
    "document": { "id": "1", "name": "John Doe", "email": "john@example.com" },
    "id": "1"
  }'
```

**Note:** For application code, use `SyncHelper` class (see Sync Strategies section below) instead of REST API for better performance.

#### Bulk Sync (DB → Elasticsearch)
Queue a job to index many documents (e.g. after fetching from your DB). Uses the **Redis queue**; a worker runs the Elasticsearch bulk API. Each document must have an `id` field. Returns `202` with `jobId`; check status via `GET /api/sync/status/:jobId`.
```http
POST /api/sync/:index/bulk
Content-Type: application/json

{
  "documents": [
    { "id": "1", "name": "User One", "email": "one@example.com" },
    { "id": "2", "name": "User Two", "email": "two@example.com" }
  ]
}
```
Response: `202` with `{ "statusCode": 202, "success": true, "data": { "jobId": "...", "documentCount": 2 }, "message": "Bulk sync job queued" }`.

From app code you can use `SyncHelper.bulkSyncToIndex(index, documents)` for direct (synchronous) bulk index in the same process.

#### Reindex
```http
POST /api/sync/:index/reindex
Content-Type: application/json

{
  "sourceIndex": "source-index-name",
  "waitForCompletion": false
}
```

#### Get Sync Status
```http
GET /api/sync/status/:jobId
```

### Health Check
```http
GET /api/health
```

## Adding a New Searchable Entity

Index configurations are defined using **JSON (.json)** files only. This makes it easy to define and modify configurations without writing code.

### Steps to Add a New Entity

1. Create a JSON file in `src/mappings/json/` directory (e.g., `orders.json`):

```json
{
  "indexName": "orders",
  "settings": {
    "number_of_shards": 1,
    "number_of_replicas": 0,
    "analysis": {
      "analyzer": {
        "autocomplete_analyzer": {
          "type": "custom",
          "tokenizer": "standard",
          "filter": ["lowercase", "autocomplete_filter"]
        },
        "autocomplete_search": {
          "type": "custom",
          "tokenizer": "standard",
          "filter": ["lowercase"]
        }
      },
      "filter": {
        "autocomplete_filter": {
          "type": "edge_ngram",
          "min_gram": 2,
          "max_gram": 20
        }
      }
    }
  },
  "mappings": {
    "properties": {
      "id": { "type": "keyword" },
      "orderNumber": {
        "type": "text",
        "fields": {
          "keyword": { "type": "keyword" },
          "autocomplete": {
            "type": "text",
            "analyzer": "autocomplete_analyzer",
            "search_analyzer": "autocomplete_search"
          }
        },
        "boost": 2.0
      },
      "customerId": { "type": "keyword" },
      "status": { "type": "keyword" },
      "total": { "type": "float" },
      "createdAt": { "type": "date" },
      "updatedAt": { "type": "date" }
    }
  },
  "searchableFields": ["orderNumber"],
  "filterableFields": ["status", "customerId", "total", "createdAt"],
  "sortableFields": ["orderNumber.keyword", "total", "createdAt"],
  "boostFields": {
    "orderNumber": 2.0
  }
}
```

2. **That's it!** The JSON config will be automatically loaded from the `json/` directory when the service starts. No code changes needed.

### Configuration Structure

Both formats require the following fields:

- **`indexName`** (string): Name of the Elasticsearch index
- **`settings`** (object): Elasticsearch index settings (shards, replicas, analyzers)
- **`mappings`** (object): Field mappings with types and properties
- **`searchableFields`** (array): Fields that can be searched via full-text search
- **`filterableFields`** (array): Fields that can be used for filtering
- **`sortableFields`** (array): Fields that can be used for sorting
- **`boostFields`** (object, optional): Field boost values for relevance scoring

Once configured, the new entity is immediately available for search, indexing, and all other operations!

## Sync Strategies

All document synchronization is handled through Redis queues (BullMQ) for reliability and scalability. This ensures that sync operations are processed asynchronously and can handle high volumes of changes.

### 1. Queue-based Sync (Recommended)

Use the `SyncHelper` class to queue sync jobs from your application:

```javascript
import { SyncHelper } from './src/sync/syncHelper.js';

// On document create
await SyncHelper.queueCreate('users', userDocument, userDocument.id);

// On document update
await SyncHelper.queueUpdate('users', documentId, updatedDocument);

// On document delete
await SyncHelper.queueDelete('users', documentId);

// Queue with options (priority, delay, retry attempts)
await SyncHelper.queueCreate('users', userDocument, userDocument.id, {
  priority: 10, // Higher priority jobs are processed first
  delay: 1000, // Delay in milliseconds before processing
  attempts: 5, // Number of retry attempts on failure
});

// Bulk queue multiple operations
await SyncHelper.queueBulk([
  { index: 'users', operation: 'create', document: user1, id: user1.id },
  { index: 'users', operation: 'update', document: user2, id: user2.id },
  { index: 'users', operation: 'delete', id: 'user-123' },
]);
```

Or use the REST API to queue sync jobs:

```bash
curl -X POST http://localhost:3000/api/sync/users \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "create",
    "document": { "id": "1", "name": "John Doe" },
    "id": "1"
  }'
```

### 2. Manual Reindex

Reindex from another Elasticsearch index or from your database:

```bash
# Reindex from another index
curl -X POST http://localhost:3000/api/sync/users/reindex \
  -H "Content-Type: application/json" \
  -d '{
    "sourceIndex": "users_backup",
    "waitForCompletion": true
  }'
```

**Note:** Database reindexing requires implementing the `reindexFromDatabase` method in `src/sync/reindexService.js` based on your database.

## Testing

Run tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Kibana

Access Kibana at `http://localhost:5601` to:
- Inspect indices and mappings
- Test queries
- View index statistics
- Debug search issues

## Production Considerations

1. **Security**: Enable Elasticsearch security (xpack.security.enabled=true) and configure authentication
2. **Scaling**: Adjust `number_of_shards` and `number_of_replicas` based on your data volume
3. **Monitoring**: 
   - Set up monitoring for Elasticsearch cluster health
   - Monitor Redis queue length and processing times
   - Set up alerts for failed sync jobs
4. **Backup**: Implement regular index snapshots
5. **Rate Limiting**: Add rate limiting to API endpoints
6. **Redis Queue**: 
   - Monitor queue length to prevent backlog
   - Configure appropriate retry strategies for failed jobs
   - Consider using Redis persistence for job durability
7. **Database Sync**: Implement the `reindexFromDatabase` method in `src/sync/reindexService.js` based on your database
8. **Sync Strategy**: Always use Redis queue-based sync (`SyncHelper`) for production - it provides better reliability, scalability, and error handling

## License

MIT

