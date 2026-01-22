/**
 * Sirv REST API SDK - TypeScript Example
 *
 * This example demonstrates common operations using the Sirv REST API SDK
 * with full TypeScript type support.
 *
 * Usage:
 *   1. Set environment variables:
 *      export SIRV_CLIENT_ID="your-client-id"
 *      export SIRV_CLIENT_SECRET="your-client-secret"
 *
 *   2. Run with ts-node:
 *      npx ts-node typescript-example.ts
 *
 *   Or compile and run:
 *      npx tsc typescript-example.ts
 *      node typescript-example.js
 */

import {
  SirvClient,
  SirvClientConfig,
  AccountInfo,
  StorageInfo,
  FileInfo,
  SearchResult,
  SirvApiError
} from 'sirv-rest-api-js';

// Configuration with type safety
const config: SirvClientConfig = {
  clientId: process.env.SIRV_CLIENT_ID!,
  clientSecret: process.env.SIRV_CLIENT_SECRET!,
  autoRefreshToken: true,
  maxRetries: 3,
  timeout: 30000
};

// Initialize client
const sirv = new SirvClient(config);

/**
 * Display account information
 */
async function displayAccountInfo(): Promise<void> {
  console.log('--- Account Info ---');
  const account: AccountInfo = await sirv.getAccountInfo();
  console.log('Account alias:', account.alias);
  console.log('CDN URL:', account.cdnURL);
  console.log('Date created:', account.dateCreated);
  console.log('');
}

/**
 * Display storage statistics
 */
async function displayStorageInfo(): Promise<void> {
  console.log('--- Storage Info ---');
  const storage: StorageInfo = await sirv.getStorageInfo();

  const usedGB = (storage.used / 1024 / 1024 / 1024).toFixed(2);
  const allowanceGB = (storage.allowance / 1024 / 1024 / 1024).toFixed(2);
  const usagePercent = ((storage.used / storage.allowance) * 100).toFixed(1);

  console.log(`Storage: ${usedGB} GB / ${allowanceGB} GB (${usagePercent}%)`);
  console.log(`Files: ${storage.files.toLocaleString()}`);
  console.log('');
}

/**
 * List folder contents using async iterator
 */
async function listFolderWithIterator(folderPath: string, limit: number = 10): Promise<void> {
  console.log(`--- Listing ${folderPath} (max ${limit} items) ---`);

  let count = 0;
  for await (const file of sirv.iterateFolderContents(folderPath)) {
    const type = file.isDirectory ? '[DIR]' : '[FILE]';
    const size = file.size ? ` (${formatSize(file.size)})` : '';
    console.log(`  ${type} ${file.filename}${size}`);

    count++;
    if (count >= limit) {
      console.log('  ... (limited output)');
      break;
    }
  }
  console.log('');
}

/**
 * Search files using async iterator
 */
async function searchWithIterator(query: string, limit: number = 5): Promise<void> {
  console.log(`--- Searching: "${query}" (max ${limit} results) ---`);

  let count = 0;
  for await (const file of sirv.iterateSearchResults({
    query,
    filters: {
      extension: ['jpg', 'jpeg', 'png', 'gif', 'webp']
    }
  })) {
    console.log(`  ${file.filename}`);
    if (file.size) {
      console.log(`    Size: ${formatSize(file.size)}`);
    }
    if (file.mtime) {
      console.log(`    Modified: ${file.mtime}`);
    }

    count++;
    if (count >= limit) {
      console.log('  ... (limited output)');
      break;
    }
  }
  console.log('');
}

/**
 * Demonstrate file operations with proper types
 */
async function demonstrateFileOperations(): Promise<void> {
  console.log('--- File Operations Demo ---');

  // Create a test folder
  const testFolder = `/sdk-test-${Date.now()}`;

  try {
    // Create folder
    console.log(`Creating folder: ${testFolder}`);
    await sirv.createFolder(testFolder);
    console.log('  Folder created successfully');

    // Get folder info
    const folderInfo: FileInfo = await sirv.getFileInfo(testFolder);
    console.log(`  Is directory: ${folderInfo.isDirectory}`);

    // Clean up - delete the test folder
    console.log(`Deleting folder: ${testFolder}`);
    await sirv.deleteFile(testFolder);
    console.log('  Folder deleted successfully');

  } catch (error) {
    if (error instanceof SirvApiError) {
      console.error(`  API Error: ${error.message} (${error.statusCode})`);
    } else {
      throw error;
    }
  }
  console.log('');
}

/**
 * Format file size in human readable format
 */
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

/**
 * Main function
 */
async function main(): Promise<void> {
  // Validate environment variables
  if (!process.env.SIRV_CLIENT_ID || !process.env.SIRV_CLIENT_SECRET) {
    console.error('Error: Please set SIRV_CLIENT_ID and SIRV_CLIENT_SECRET environment variables');
    process.exit(1);
  }

  console.log('=== Sirv REST API - TypeScript Example ===\n');

  try {
    // Connect
    console.log('Connecting to Sirv API...');
    await sirv.connect();
    console.log('Connected successfully!\n');

    // Run demonstrations
    await displayAccountInfo();
    await displayStorageInfo();
    await listFolderWithIterator('/');
    await searchWithIterator('*');
    await demonstrateFileOperations();

    console.log('=== Example completed successfully! ===');

  } catch (error) {
    if (error instanceof SirvApiError) {
      console.error('API Error:', error.message);
      console.error('Status Code:', error.statusCode);
      if (error.errorCode) {
        console.error('Error Code:', error.errorCode);
      }
    } else if (error instanceof Error) {
      console.error('Error:', error.message);
    } else {
      console.error('Unknown error:', error);
    }
    process.exit(1);
  }
}

// Run
main();
