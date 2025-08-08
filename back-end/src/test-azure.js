// Simple script to test Azure Storage connection
require('dotenv').config();

console.log('Testing Azure Storage connection...');
console.log(
  'Connection string length:',
  process.env.AZURE_STORAGE_CONNECTION_STRING?.length || 0,
);
console.log('Container name:', process.env.AZURE_STORAGE_CONTAINER_NAME);

const { BlobServiceClient } = require('@azure/storage-blob');

async function testConnection() {
  try {
    if (!process.env.AZURE_STORAGE_CONNECTION_STRING) {
      console.error('Azure Storage connection string is not set!');
      return;
    }

    const blobServiceClient = BlobServiceClient.fromConnectionString(
      process.env.AZURE_STORAGE_CONNECTION_STRING,
    );

    const containerName =
      process.env.AZURE_STORAGE_CONTAINER_NAME || 'standards';
    const containerClient = blobServiceClient.getContainerClient(containerName);

    // Test if container exists
    const exists = await containerClient.exists();
    console.log(`Container '${containerName}' exists:`, exists);

    if (!exists) {
      console.log(`Creating container '${containerName}'...`);
      await containerClient.create();
      console.log('Container created successfully!');
    }

    // List blobs in container
    console.log(`Listing blobs in container '${containerName}'...`);
    let blobs = [];
    for await (const blob of containerClient.listBlobsFlat()) {
      blobs.push({
        name: blob.name,
        size: blob.properties.contentLength,
        lastModified: blob.properties.lastModified,
      });
    }

    console.log(`Found ${blobs.length} blobs:`);
    blobs.forEach((blob) => {
      console.log(`- ${blob.name} (${blob.size} bytes)`);
    });

    console.log('Azure Storage connection test completed successfully!');
  } catch (error) {
    console.error('Error testing Azure Storage connection:', error.message);
    console.error(error);
  }
}

testConnection();
