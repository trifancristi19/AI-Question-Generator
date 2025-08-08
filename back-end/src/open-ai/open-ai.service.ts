import { Injectable } from '@nestjs/common';
import {OpenAI } from "openai";

@Injectable()
export class OpenAiService {
  private openai: OpenAI;
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async processText(text: string, prompt: string = "", requireJson: boolean = false): Promise<string> {
    let fullText = prompt + text;
    
    // If JSON is required, add explicit instructions
    if (requireJson) {
      fullText += "\n\nIMPORTANT: Your response MUST be valid JSON only. Do not include any explanatory text before or after the JSON. Do not use markdown code blocks. Just return the raw JSON object.";
    }
    
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: fullText }],
      response_format: requireJson ? { type: "json_object" } : undefined,
    });

    return response.choices[0].message?.content || 'Error during openai response';
  }
}
