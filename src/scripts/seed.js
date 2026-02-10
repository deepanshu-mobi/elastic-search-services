import { IndexManager } from '../indices/IndexManager.js';
import { DocumentManager } from '../indices/DocumentManager.js';
import { getIndexConfig, getAllIndexNames } from '../mappings/index.js';
import { logger } from '../utils/logger.js';

// Sample data
const sampleUsers = [
  {
    id: '1',
    name: 'John Doe',
    email: 'john.doe@example.com',
    status: 'active',
    role: 'admin',
    createdAt: new Date('2024-01-15').toISOString(),
    updatedAt: new Date('2024-01-15').toISOString(),
  },
  {
    id: '2',
    name: 'Jane Smith',
    email: 'jane.smith@example.com',
    status: 'active',
    role: 'user',
    createdAt: new Date('2024-01-16').toISOString(),
    updatedAt: new Date('2024-01-16').toISOString(),
  },
  {
    id: '3',
    name: 'Bob Johnson',
    email: 'bob.johnson@example.com',
    status: 'inactive',
    role: 'user',
    createdAt: new Date('2024-01-17').toISOString(),
    updatedAt: new Date('2024-01-17').toISOString(),
  },
  {
    id: '4',
    name: 'Alice Williams',
    email: 'alice.williams@example.com',
    status: 'active',
    role: 'moderator',
    createdAt: new Date('2024-01-18').toISOString(),
    updatedAt: new Date('2024-01-18').toISOString(),
  },
  {
    id: '5',
    name: 'Charlie Brown',
    email: 'charlie.brown@example.com',
    status: 'active',
    role: 'user',
    createdAt: new Date('2024-01-19').toISOString(),
    updatedAt: new Date('2024-01-19').toISOString(),
  },
];

const sampleProducts = [
  {
    id: '1',
    name: 'Laptop Pro 15',
    description: 'High-performance laptop with 16GB RAM and 512GB SSD',
    category: 'electronics',
    price: 1299.99,
    stock: 50,
    status: 'active',
    tags: ['laptop', 'computer', 'electronics'],
    createdAt: new Date('2024-01-10').toISOString(),
    updatedAt: new Date('2024-01-10').toISOString(),
  },
  {
    id: '2',
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse with long battery life',
    category: 'electronics',
    price: 29.99,
    stock: 200,
    status: 'active',
    tags: ['mouse', 'accessories', 'electronics'],
    createdAt: new Date('2024-01-11').toISOString(),
    updatedAt: new Date('2024-01-11').toISOString(),
  },
  {
    id: '3',
    name: 'Office Chair',
    description: 'Comfortable ergonomic office chair with lumbar support',
    category: 'furniture',
    price: 199.99,
    stock: 30,
    status: 'active',
    tags: ['chair', 'furniture', 'office'],
    createdAt: new Date('2024-01-12').toISOString(),
    updatedAt: new Date('2024-01-12').toISOString(),
  },
  {
    id: '4',
    name: 'Standing Desk',
    description: 'Adjustable height standing desk for home office',
    category: 'furniture',
    price: 449.99,
    stock: 15,
    status: 'active',
    tags: ['desk', 'furniture', 'office'],
    createdAt: new Date('2024-01-13').toISOString(),
    updatedAt: new Date('2024-01-13').toISOString(),
  },
  {
    id: '5',
    name: 'Mechanical Keyboard',
    description: 'RGB mechanical keyboard with Cherry MX switches',
    category: 'electronics',
    price: 149.99,
    stock: 75,
    status: 'active',
    tags: ['keyboard', 'accessories', 'electronics'],
    createdAt: new Date('2024-01-14').toISOString(),
    updatedAt: new Date('2024-01-14').toISOString(),
  },
];

async function seedIndex(indexName, documents) {
  try {
    logger.info(`Seeding index: ${indexName}`);

    // Get index configuration
    const indexConfig = getIndexConfig(indexName);
    const indexManager = new IndexManager(indexConfig);
    const documentManager = new DocumentManager(indexName);

    // Create index if it doesn't exist
    const exists = await indexManager.indexExists();
    if (exists) {
      logger.info(`Index ${indexName} already exists, deleting...`);
      await indexManager.deleteIndex();
    }

    // Create index
    await indexManager.createIndex();
    logger.info(`Index ${indexName} created`);

    // Bulk index documents
    const result = await documentManager.bulkIndex(documents);
    logger.info(`Indexed ${result.successful} documents in ${indexName}`);

    return result;
  } catch (error) {
    logger.error(`Error seeding index ${indexName}:`, error);
    throw error;
  }
}

async function seed() {
  try {
    logger.info('Starting seed process...');

    // Seed users
    await seedIndex('users', sampleUsers);

    // Seed products
    await seedIndex('products', sampleProducts);

    logger.info('Seed process completed successfully!');
    process.exit(0);
  } catch (error) {
    logger.error('Seed process failed:', error);
    process.exit(1);
  }
}

// Run seed
seed();

