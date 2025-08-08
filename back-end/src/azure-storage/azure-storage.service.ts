import { Injectable, Logger } from '@nestjs/common';
import { BlobServiceClient, ContainerClient } from '@azure/storage-blob';
import { azureStorageConfig } from '../config/azure-storage.config';
import * as fs from 'fs';

@Injectable()
export class AzureStorageService {
  private blobServiceClient: BlobServiceClient;
  private containerClient: ContainerClient;
  private readonly logger = new Logger(AzureStorageService.name);

  constructor() {
    try {
      // Debug logs to see what's being loaded
      console.log(
        `Connection string length: ${azureStorageConfig.connectionString?.length || 0}`,
      );
      console.log(`Container name: ${azureStorageConfig.containerName}`);

      if (!azureStorageConfig.connectionString) {
        throw new Error(
          'Azure Storage connection string not provided. Please set AZURE_STORAGE_CONNECTION_STRING in .env file',
        );
      }

      this.blobServiceClient = BlobServiceClient.fromConnectionString(
        azureStorageConfig.connectionString,
      );
      this.containerClient = this.blobServiceClient.getContainerClient(
        azureStorageConfig.containerName,
      );
      this.initContainer().catch((err) => {
        this.logger.error('Failed to initialize container', err);
        throw err;
      });
    } catch (error) {
      this.logger.error('Failed to initialize Azure Storage', error);
      throw new Error(
        `Azure Storage initialization failed: ${error.message}. Please check your connection string.`,
      );
    }
  }

  private async initContainer(): Promise<void> {
    try {
      // Create the container if it doesn't exist
      const exists = await this.containerClient.exists();
      if (!exists) {
        this.logger.log(
          `Creating container "${azureStorageConfig.containerName}"`,
        );
        await this.containerClient.create();
      }
    } catch (error) {
      this.logger.error('Failed to create container', error);
      throw error;
    }
  }

  /**
   * Upload a file to Azure Blob Storage
   * @param file The file buffer or local path
   * @param blobName The name to give the blob (file name)
   * @returns The URL of the uploaded blob
   */
  async uploadFile(
    file: Express.Multer.File | string,
    blobName: string,
  ): Promise<string> {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);

      let data: Buffer;
      if (typeof file === 'string') {
        // If file is a path to a local file
        data = fs.readFileSync(file);
      } else {
        // If file is a Multer file
        data = fs.readFileSync(file.path);
      }

      // Upload file to Azure Blob Storage
      await blockBlobClient.upload(data, data.length);

      // Return the URL to the blob
      return blockBlobClient.url;
    } catch (error) {
      this.logger.error(`Failed to upload blob "${blobName}" to Azure`, error);
      throw new Error(`Failed to upload file to Azure: ${error.message}`);
    }
  }

  /**
   * Download a file from Azure Blob Storage
   * @param blobName The name of the blob to download
   * @param localFilePath Optional local file path to save to
   * @returns The local file path or the blob data
   */
  async downloadFile(
    blobName: string,
    localFilePath?: string,
  ): Promise<Buffer | string> {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);

      // Check if blob exists
      const exists = await blockBlobClient.exists();
      if (!exists) {
        throw new Error(`File "${blobName}" does not exist in Azure Storage`);
      }

      if (localFilePath) {
        // Download to local file
        await blockBlobClient.downloadToFile(localFilePath);
        return localFilePath;
      } else {
        // Download as buffer
        const downloadResponse = await blockBlobClient.download(0);
        const chunks: Buffer[] = [];

        // Add null check for readableStreamBody
        if (downloadResponse.readableStreamBody) {
          for await (const chunk of downloadResponse.readableStreamBody) {
            // Handle different possible chunk types properly
            if (Buffer.isBuffer(chunk)) {
              chunks.push(chunk);
            } else if (typeof chunk === 'string') {
              chunks.push(Buffer.from(chunk, 'utf-8'));
            } else {
              // Handle binary data (Uint8Array or similar)
              chunks.push(Buffer.from(chunk as Uint8Array));
            }
          }
          return Buffer.concat(chunks);
        } else {
          throw new Error('Download response body is undefined');
        }
      }
    } catch (error) {
      this.logger.error(
        `Failed to download blob "${blobName}" from Azure`,
        error,
      );
      throw new Error(`Failed to download file from Azure: ${error.message}`);
    }
  }

  /**
   * Get a list of all blobs in the container
   * @returns Array of blob information
   */
  async listFiles(): Promise<
    Array<{ name: string; size: number; lastModified: Date }>
  > {
    try {
      const result: Array<{ name: string; size: number; lastModified: Date }> =
        [];

      // List all blobs in the container
      for await (const blob of this.containerClient.listBlobsFlat()) {
        result.push({
          name: blob.name,
          size: blob.properties.contentLength || 0,
          lastModified: blob.properties.lastModified || new Date(),
        });
      }

      return result;
    } catch (error) {
      this.logger.error('Failed to list blobs from Azure', error);
      throw new Error(`Failed to list files from Azure: ${error.message}`);
    }
  }

  /**
   * Delete a blob from Azure Blob Storage
   * @param blobName The name of the blob to delete
   * @returns True if successful, false otherwise
   */
  async deleteFile(blobName: string): Promise<boolean> {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);

      // Delete the blob
      await blockBlobClient.delete();
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to delete blob "${blobName}" from Azure`,
        error,
      );
      throw new Error(`Failed to delete file from Azure: ${error.message}`);
    }
  }
}
