import { GoogleGenAI } from '@google/genai';
import axios from 'axios';

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  execute: (args: Record<string, unknown>) => Promise<unknown>;
}

export interface GenerateOptions {
  systemInstruction: string;
  prompt: string;
  schema?: Record<string, unknown>;
  tools?: ToolDefinition[];
  timeoutMs?: number;
}

export interface AIProviderResult<T = unknown> {
  text: string;
  structured?: T;
  provider: string;
  model: string;
  toolCallsExecuted: string[];
}

export interface AIProvider {
  readonly providerName: 'gemini' | 'openai' | 'groq';
  readonly modelName: string;
  isConfigured(): boolean;
  generateText(options: GenerateOptions): Promise<AIProviderResult<string>>;
  generateStructured<T>(options: GenerateOptions & { schema: Record<string, unknown> }): Promise<AIProviderResult<T>>;
}

export class AIProviderError extends Error {
  constructor(
    message: string,
    public readonly code: 'UNCONFIGURED' | 'TIMEOUT' | 'UPSTREAM_ERROR' | 'INVALID_OUTPUT',
    public readonly provider: string
  ) {
    super(message);
    this.name = 'AIProviderError';
  }
}

export class GeminiProvider implements AIProvider {
  readonly providerName = 'gemini' as const;
  readonly modelName = 'gemini-4-hydrogen';
  private client: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      throw new AIProviderError('GEMINI_API_KEY is not configured', 'UNCONFIGURED', this.providerName);
    }
    if (!this.client) {
      this.client = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
    }
    return this.client;
  }

  isConfigured(): boolean {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  }

  async generateText(options: GenerateOptions): Promise<AIProviderResult<string>> {
    const ai = this.getClient();
    const toolCallsExecuted: string[] = [];

    const sdkTools = options.tools?.map((t) => ({
      type: 'function' as const,
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    }));

    const basePayload: Record<string, unknown> = {
      model: this.modelName,
      input: options.prompt,
      system_instruction: options.systemInstruction,
      store: false,
    };
    if (sdkTools && sdkTools.length > 0) {
      basePayload.tools = sdkTools;
    }

    let interaction = await ai.interactions.create(basePayload as never);

    // Handle up to 2 function-calling rounds deterministically
    let rounds = 0;
    const accumulatedSteps: unknown[] = [
      { type: 'user_input', content: [{ type: 'text', text: options.prompt }] },
    ];

    while (rounds < 2 && options.tools && options.tools.length > 0) {
      const steps = (interaction.steps ?? []) as Array<{
        type: string;
        id?: string;
        name?: string;
        arguments?: Record<string, unknown>;
      }>;
      const calls = steps.filter((s) => s.type === 'function_call');
      if (calls.length === 0) break;

      accumulatedSteps.push(...steps);
      const resultSteps = await Promise.all(
        calls.map(async (call) => {
          const tool = options.tools?.find((t) => t.name === call.name);
          if (!tool) {
            return {
              type: 'function_result' as const,
              call_id: call.id ?? '',
              name: call.name ?? 'unknown',
              result: JSON.stringify({ error: `Tool ${call.name} not found` }),
            };
          }
          toolCallsExecuted.push(tool.name);
          const output = await tool.execute(call.arguments ?? {});
          return {
            type: 'function_result' as const,
            call_id: call.id ?? '',
            name: call.name ?? tool.name,
            result: JSON.stringify(output),
          };
        })
      );

      accumulatedSteps.push(...resultSteps);
      interaction = await ai.interactions.create({
        model: this.modelName,
        input: accumulatedSteps,
        system_instruction: options.systemInstruction,
        tools: sdkTools,
        store: false,
      } as never);
      rounds += 1;
    }

    const text = interaction.output_text?.trim();
    if (!text) {
      throw new AIProviderError('Empty response from Gemini Interactions API', 'INVALID_OUTPUT', this.providerName);
    }

    return {
      text,
      structured: text,
      provider: this.providerName,
      model: this.modelName,
      toolCallsExecuted,
    };
  }

  async generateStructured<T>(
    options: GenerateOptions & { schema: Record<string, unknown> }
  ): Promise<AIProviderResult<T>> {
    const ai = this.getClient();
    const interaction = await ai.interactions.create({
      model: this.modelName,
      input: options.prompt,
      system_instruction: options.systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: options.schema,
      },
    } as never);

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new AIProviderError('Empty JSON response from Gemini', 'INVALID_OUTPUT', this.providerName);
    }

    try {
      const parsed = JSON.parse(raw) as T;
      return {
        text: raw,
        structured: parsed,
        provider: this.providerName,
        model: this.modelName,
        toolCallsExecuted: [],
      };
    } catch {
      throw new AIProviderError('Malformed JSON returned by Gemini', 'INVALID_OUTPUT', this.providerName);
    }
  }
}

abstract class OpenAICompatibleProvider implements AIProvider {
  abstract readonly providerName: 'openai' | 'groq';
  abstract readonly modelName: string;
  protected abstract readonly endpoint: string;
  protected abstract getApiKey(): string | undefined;

  isConfigured(): boolean {
    const key = this.getApiKey()?.trim();
    return Boolean(key && key.length > 8);
  }

  async generateText(options: GenerateOptions): Promise<AIProviderResult<string>> {
    const apiKey = this.getApiKey()?.trim();
    if (!apiKey) {
      throw new AIProviderError(`${this.providerName.toUpperCase()} API key is not configured`, 'UNCONFIGURED', this.providerName);
    }

    const response = await axios.post(
      this.endpoint,
      {
        model: this.modelName,
        messages: [
          { role: 'system', content: options.systemInstruction },
          { role: 'user', content: options.prompt },
        ],
        temperature: 0.3,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: options.timeoutMs ?? 15000,
      }
    );

    const text = response.data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new AIProviderError(`Empty output from ${this.providerName}`, 'INVALID_OUTPUT', this.providerName);
    }

    return {
      text,
      structured: text,
      provider: this.providerName,
      model: this.modelName,
      toolCallsExecuted: [],
    };
  }

  async generateStructured<T>(
    options: GenerateOptions & { schema: Record<string, unknown> }
  ): Promise<AIProviderResult<T>> {
    const apiKey = this.getApiKey()?.trim();
    if (!apiKey) {
      throw new AIProviderError(`${this.providerName.toUpperCase()} API key is not configured`, 'UNCONFIGURED', this.providerName);
    }

    const schemaInstruction = `${options.systemInstruction}\nRespond ONLY with valid JSON matching this schema:\n${JSON.stringify(options.schema)}`;

    const response = await axios.post(
      this.endpoint,
      {
        model: this.modelName,
        messages: [
          { role: 'system', content: schemaInstruction },
          { role: 'user', content: options.prompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: options.timeoutMs ?? 15000,
      }
    );

    const raw = response.data?.choices?.[0]?.message?.content?.trim();
    if (!raw) {
      throw new AIProviderError(`Empty JSON output from ${this.providerName}`, 'INVALID_OUTPUT', this.providerName);
    }

    try {
      const parsed = JSON.parse(raw) as T;
      return {
        text: raw,
        structured: parsed,
        provider: this.providerName,
        model: this.modelName,
        toolCallsExecuted: [],
      };
    } catch {
      throw new AIProviderError(`Malformed JSON from ${this.providerName}`, 'INVALID_OUTPUT', this.providerName);
    }
  }
}

export class OpenAIProvider extends OpenAICompatibleProvider {
  readonly providerName = 'openai' as const;
  readonly modelName = 'gpt-4o-mini';
  protected readonly endpoint = 'https://api.openai.com/v1/chat/completions';
  protected getApiKey() {
    return process.env.OPENAI_API_KEY;
  }
}

export class GroqProvider extends OpenAICompatibleProvider {
  readonly providerName = 'groq' as const;
  readonly modelName = 'llama-3.3-70b-versatile';
  protected readonly endpoint = 'https://api.groq.com/openai/v1/chat/completions';
  protected getApiKey() {
    return process.env.GROQ_API_KEY;
  }
}
