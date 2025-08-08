require('dotenv').config();
const { BlobServiceClient } = require('@azure/storage-blob');

async function uploadBlob() {
  console.log('Testing Azure Storage Blob upload...');

  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || 'standards';
  const blobName = 'test-file-' + Date.now() + '.txt';
  const content =
    'Hello Azure Storage! This is a test file created on ' +
    new Date().toString();

  if (!connectionString) {
    console.error(
      'Azure Storage connection string is not defined in environment variables',
    );
    return;
  }

  console.log(`Container name: ${containerName}`);
  console.log(`Blob name: ${blobName}`);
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

    if (!containerExists) {
      console.log(`Creating container '${containerName}'...`);
      await containerClient.create();
      console.log(`Container '${containerName}' created.`);
    }

    // Get a block blob client
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);

    // Upload data to the blob
    console.log(`Uploading blob '${blobName}'...`);
    const uploadResponse = await blockBlobClient.upload(
      content,
      content.length,
    );
    console.log(`Blob '${blobName}' uploaded successfully.`);
    console.log('Upload response:', {
      etag: uploadResponse.etag,
      lastModified: uploadResponse.lastModified,
      requestId: uploadResponse.requestId,
    });

    // Get blob properties
    const properties = await blockBlobClient.getProperties();
    console.log('Blob properties:', {
      name: blobName,
      contentLength: properties.contentLength,
      contentType: properties.contentType,
      lastModified: properties.lastModified,
    });

    return {
      blobName,
      uploadResponse,
      properties,
    };
  } catch (error) {
    console.error('Error uploading to Azure Storage:', error.message);
    if (error.details) {
      console.error('Error details:', error.details);
    }
  }
}

uploadBlob()
  .then(() => console.log('Test completed.'))
  .catch((error) => console.error('Test failed:', error));
