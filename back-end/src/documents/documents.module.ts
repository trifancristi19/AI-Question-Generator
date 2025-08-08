import { Module } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { OpenAiModule } from '../open-ai/open-ai.module';
import { AzureStorageModule } from '../azure-storage/azure-storage.module';
import {ExportToService} from "./export-to.service";
import {GeneratePromptService} from "./prompts/generate.prompt";

@Module({
  controllers: [DocumentsController],
  providers: [DocumentsService, ExportToService, GeneratePromptService],
  imports: [OpenAiModule, AzureStorageModule],
})
export class DocumentsModule {}
