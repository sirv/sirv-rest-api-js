/**
 * Sirv REST API SDK - Node.js Example
 *
 * This example demonstrates common operations using the Sirv REST API SDK.
 *
 * Usage:
 *   1. Set environment variables:
 *      export SIRV_CLIENT_ID="your-client-id"
 *      export SIRV_CLIENT_SECRET="your-client-secret"
 *
 *   2. Run the example:
 *      node node-example.js
 */

const { SirvClient } = require('sirv-rest-api-js');
const fs = require('fs');
const path = require('path');

// Initialize the client
const sirv = new SirvClient({
  clientId: process.env.SIRV_CLIENT_ID,
  clientSecret: process.env.SIRV_CLIENT_SECRET,
  // Optional configuration
  autoRefreshToken: true,
  maxRetries: 3,
  timeout: 30000
});

async function main() {
  try {
    // Check credentials
    if (!process.env.SIRV_CLIENT_ID || !process.env.SIRV_CLIENT_SECRET) {
      console.error('Error: Please set SIRV_CLIENT_ID and SIRV_CLIENT_SECRET environment variables');
      process.exit(1);
    }

    console.log('=== Sirv REST API - Node.js Example ===\n');

    // Connect to API
    console.log('Connecting to Sirv API...');
    await sirv.connect();
    console.log('Connected successfully!\n');

    // Get account info
    console.log('--- Account Info ---');
    const account = await sirv.getAccountInfo();
    console.log('Account alias:', account.alias);
    console.log('CDN URL:', account.cdnURL);
    console.log('');

    // Get storage info
    console.log('--- Storage Info ---');
    const storage = await sirv.getStorageInfo();
    const usedGB = (storage.used / 1024 / 1024 / 1024).toFixed(2);
    const allowanceGB = (storage.allowance / 1024 / 1024 / 1024).toFixed(2);
    console.log(`Storage used: ${usedGB} GB / ${allowanceGB} GB`);
    console.log(`Total files: ${storage.files}`);
    console.log('');

    // List root folder
    console.log('--- Root Folder Contents ---');
    const rootFolder = await sirv.readFolderContents('/');
    console.log(`Found ${rootFolder.contents.length} items:`);
    rootFolder.contents.slice(0, 10).forEach(item => {
      const type = item.isDirectory ? '[DIR]' : '[FILE]';
      const size = item.size ? ` (${(item.size / 1024).toFixed(1)} KB)` : '';
      console.log(`  ${type} ${item.filename}${size}`);
    });
    if (rootFolder.contents.length > 10) {
      console.log(`  ... and ${rootFolder.contents.length - 10} more`);
    }
    console.log('');

    // Search for images
    console.log('--- Search for Images ---');
    const searchResults = await sirv.searchFiles({
      query: '*',
      size: 5,
      filters: {
        extension: ['jpg', 'jpeg', 'png', 'gif']
      },
      sort: {
        field: 'mtime',
        order: 'desc'
      }
    });
    console.log(`Found ${searchResults.total} image files (showing 5 most recent):`);
    searchResults.hits.forEach(file => {
      console.log(`  ${file.filename}`);
    });
    console.log('');

    // Example: Upload a file (uncomment to test)
    // console.log('--- Upload Example ---');
    // const localFile = './test-image.jpg';
    // if (fs.existsSync(localFile)) {
    //   const remotePath = `/uploads/test-${Date.now()}.jpg`;
    //   await sirv.uploadFile(remotePath, localFile);
    //   console.log(`Uploaded to: ${account.cdnURL}${remotePath}`);
    // }

    // Example: Download a file (uncomment to test)
    // console.log('--- Download Example ---');
    // if (searchResults.hits.length > 0) {
    //   const fileToDownload = searchResults.hits[0].filename;
    //   const downloadPath = './downloaded-image.jpg';
    //   await sirv.downloadFileTo(fileToDownload, downloadPath);
    //   console.log(`Downloaded ${fileToDownload} to ${downloadPath}`);
    // }

    // Get rate limits
    console.log('--- Rate Limits ---');
    const limits = await sirv.getAccountLimits();
    if (limits.rest) {
      console.log(`REST API: ${limits.rest.remaining}/${limits.rest.limit} remaining`);
    }
    console.log('');

    console.log('=== Example completed successfully! ===');

  } catch (error) {
    console.error('Error:', error.message);
    if (error.statusCode) {
      console.error('Status code:', error.statusCode);
    }
    process.exit(1);
  }
}

// Run the example
main();
