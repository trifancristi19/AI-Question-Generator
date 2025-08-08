require('dotenv').config();
const { BlobServiceClient } = require('@azure/storage-blob');

async function listBlobs() {
  console.log('Testing Azure Storage Blob listing...');

  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || 'standards';

  if (!connectionString) {
    console.error(
      'Azure Storage connection string is not defined in environment variables',
    );
    return;
  }

  console.log(`Container name: ${containerName}`);
  console.log(`Connection string length: ${connectionString.length}`);

  try {
    // Create a BlobServiceClient
    const blobServiceClient =
      BlobServiceClient.fromConnectionString(connectionString);

    // Get a reference to the container
    const containerClient = blobServiceClient.getContainerClient(containerName);

    // Check if container exists
    const containerExists = await containerClient.exists();
    console.log(`Container '${containerName}' exists: ${containerExists}`);

    if (containerExists) {
      console.log(`Listing blobs in container '${containerName}':`);

      // List blobs in the container
      let i = 1;
      const blobs = [];

      for await (const blob of containerClient.listBlobsFlat()) {
        console.log(
          `Blob ${i++}: ${blob.name}, Size: ${blob.properties.contentLength} bytes, Last Modified: ${blob.properties.lastModified}`,
        );
        blobs.push({
          name: blob.name,
          size: blob.properties.contentLength,
          lastModified: blob.properties.lastModified,
        });
      }

      console.log(`Total blobs found: ${blobs.length}`);
      return blobs;
    } else {
      console.log(`Container '${containerName}' does not exist.`);
    }
  } catch (error) {
    console.error('Error connecting to Azure Storage:', error.message);
  }
}

listBlobs()
  .then(() => console.log('Test completed.'))
  .catch((error) => console.error('Test failed:', error));
