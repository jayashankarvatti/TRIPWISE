import {
  AIProvider,
  AIProviderError,
  AIProviderResult,
  GeminiProvider,
  GenerateOptions,
  GroqProvider,
  OpenAIProvider,
} from './aiProvider.js';

const providers: Record<'gemini' | 'openai' | 'groq', AIProvider> = {
  gemini: new GeminiProvider(),
  openai: new OpenAIProvider(),
  groq: new GroqProvider(),
};

// Short circuit-breaker cooldown when upstream returns 429 quota / auth failure
// so multi-agent pipelines fall back immediately instead of cascading timeouts.
const cooldownMap = new Map<string, { until: number; reason: string }>();

export function getActiveProvider(): AIProvider {
  const configured = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  if (configured === 'openai') return providers.openai;
  if (configured === 'groq') return providers.groq;
  return providers.gemini;
}

export function getProviderStatus() {
  const active = getActiveProvider();
  const cooldown = cooldownMap.get(active.providerName);
  const inCooldown = Boolean(cooldown && cooldown.until > Date.now());
  return {
    activeProvider: active.providerName,
    model: active.modelName,
    configured: active.isConfigured(),
    inFallbackCooldown: inCooldown,
    availableProviders: Object.values(providers).map((p) => ({
      name: p.providerName,
      model: p.modelName,
      configured: p.isConfigured(),
    })),
  };
}

export function clearProviderCooldown(): void {
  cooldownMap.clear();
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, providerName: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new AIProviderError(`AI request exceeded ${timeoutMs}ms timeout`, 'TIMEOUT', providerName));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function isNonRetryableUpstreamError(err: unknown): { nonRetryable: boolean; reason: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  if (status === 429 || /429|rate limit|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
    return { nonRetryable: true, reason: 'Upstream AI quota/rate limit reached (429)' };
  }
  if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return { nonRetryable: true, reason: 'AI API key rejected or unauthorized' };
  }
  return { nonRetryable: false, reason: msg };
}

export async function executeWithRetry<T>(
  operation: (provider: AIProvider) => Promise<AIProviderResult<T>>,
  options?: { timeoutMs?: number; maxRetries?: number }
): Promise<AIProviderResult<T>> {
  const provider = getActiveProvider();
  if (!provider.isConfigured()) {
    throw new AIProviderError(`${provider.providerName} credentials are unavailable`, 'UNCONFIGURED', provider.providerName);
  }

  const activeCooldown = cooldownMap.get(provider.providerName);
  if (activeCooldown && activeCooldown.until > Date.now()) {
    throw new AIProviderError(activeCooldown.reason, 'UPSTREAM_ERROR', provider.providerName);
  }

  const timeoutMs = options?.timeoutMs ?? 9000;
  const maxRetries = options?.maxRetries ?? 1;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await withTimeout(operation(provider), timeoutMs, provider.providerName);
    } catch (err) {
      lastError = err;
      const check = isNonRetryableUpstreamError(err);
      if (check.nonRetryable) {
        cooldownMap.set(provider.providerName, {
          until: Date.now() + 60_000,
          reason: check.reason,
        });
        throw new AIProviderError(check.reason, 'UPSTREAM_ERROR', provider.providerName);
      }
      if (err instanceof AIProviderError && err.code === 'UNCONFIGURED') {
        throw err;
      }
      if (err instanceof AIProviderError && err.code === 'TIMEOUT') {
        // Trip short 30s cooldown on timeout so parallel agents fall back immediately
        cooldownMap.set(provider.providerName, {
          until: Date.now() + 30_000,
          reason: err.message,
        });
        throw err;
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
      }
    }
  }

  if (lastError instanceof AIProviderError) {
    throw lastError;
  }
  const message = lastError instanceof Error ? lastError.message : 'Unknown AI provider failure';
  throw new AIProviderError(message, 'UPSTREAM_ERROR', provider.providerName);
}

export async function generateStructuredWithProvider<T>(
  options: GenerateOptions & { schema: Record<string, unknown> }
): Promise<AIProviderResult<T>> {
  return executeWithRetry((provider) => provider.generateStructured<T>(options), {
    timeoutMs: options.timeoutMs ?? 9000,
    maxRetries: 1,
  });
}

export async function generateTextWithProvider(
  options: GenerateOptions
): Promise<AIProviderResult<string>> {
  return executeWithRetry((provider) => provider.generateText(options), {
    timeoutMs: options.timeoutMs ?? 9000,
    maxRetries: 1,
  });
}
