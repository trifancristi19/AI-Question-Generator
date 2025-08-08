import { Module } from '@nestjs/common';
import { DocumentsModule } from './documents/documents.module';
import { OpenAiModule } from './open-ai/open-ai.module';
import { ConfigModule } from '@nestjs/config';
import { AzureStorageModule } from './azure-storage/azure-storage.module';

@Module({
  imports: [
    DocumentsModule,
    OpenAiModule,
    AzureStorageModule,
    ConfigModule.forRoot({ isGlobal: true }),
  ],
})
export class AppModule {}
