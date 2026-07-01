import { getAppUrl, getOpenRouterApiKey } from './config';

const MODELS_URL = 'https://openrouter.ai/api/v1/models';
const CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const CACHE_TTL_MS = 30 * 60 * 1000;

interface OpenRouterModel {
  id: string;
  name?: string;
  pricing?: { prompt?: string; completion?: string; request?: string };
}

interface ModelsCache {
  models: string[];
  fetchedAt: number;
}

/** 런타임 중 실패한 모델 — warm instance 동안 재시도하지 않음 */
const blockedModels = new Set<string>();
let modelsCache: ModelsCache | null = null;

function isFreeModel(model: OpenRouterModel): boolean {
  const prompt = parseFloat(model.pricing?.prompt ?? '999');
  const completion = parseFloat(model.pricing?.completion ?? '999');
  const request = parseFloat(model.pricing?.request ?? '0');
  return prompt === 0 && completion === 0 && request === 0;
}

function isUnavailableError(status: number, body: string): boolean {
  if (status === 404 || status === 410) return true;
  const lower = body.toLowerCase();
  return (
    lower.includes('no endpoints found') ||
    lower.includes('model not found') ||
    lower.includes('does not exist') ||
    lower.includes('not available') ||
    lower.includes('deprecated')
  );
}

export async function getFreeModelIds(): Promise<string[]> {
  const now = Date.now();
  if (modelsCache && now - modelsCache.fetchedAt < CACHE_TTL_MS) {
    return modelsCache.models.filter((id) => !blockedModels.has(id));
  }

  try {
    const res = await fetch(MODELS_URL, { next: { revalidate: 1800 } });
    if (!res.ok) throw new Error(`models HTTP ${res.status}`);
    const json = (await res.json()) as { data?: OpenRouterModel[] };
    const freeIds = (json.data ?? [])
      .filter(isFreeModel)
      .map((m) => m.id)
      .filter((id) => !blockedModels.has(id));

    // :free 접미사 모델 우선
    freeIds.sort((a, b) => {
      const aFree = a.includes(':free') ? 0 : 1;
      const bFree = b.includes(':free') ? 0 : 1;
      return aFree - bFree;
    });

    modelsCache = { models: freeIds, fetchedAt: now };
    return freeIds;
  } catch {
    return getFallbackFreeModels();
  }
}

function getFallbackFreeModels(): string[] {
  return [
    'google/gemma-2-9b-it:free',
    'meta-llama/llama-3.2-3b-instruct:free',
    'meta-llama/llama-3.1-8b-instruct:free',
    'qwen/qwen-2.5-72b-instruct:free',
    'mistralai/mistral-7b-instruct:free',
  ].filter((id) => !blockedModels.has(id));
}

export interface ChatResult {
  content: string;
  model: string;
}

export async function chatWithFreeModels(
  systemPrompt: string,
  userPrompt: string
): Promise<ChatResult | null> {
  const apiKey = getOpenRouterApiKey();
  if (!apiKey) return null;

  const models = await getFreeModelIds();
  if (models.length === 0) return null;

  for (const model of models) {
    try {
      const res = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': getAppUrl(),
          'X-Title': 'Franchise Analyzer',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 1200,
          temperature: 0.4,
        }),
      });

      const text = await res.text();
      if (!res.ok) {
        if (isUnavailableError(res.status, text)) {
          blockedModels.add(model);
        }
        continue;
      }

      const data = JSON.parse(text) as {
        choices?: { message?: { content?: string } }[];
        error?: { message?: string };
      };

      if (data.error) {
        blockedModels.add(model);
        continue;
      }

      const content = data.choices?.[0]?.message?.content?.trim();
      if (content) return { content, model };
    } catch {
      blockedModels.add(model);
    }
  }

  return null;
}

export function getBlockedModelCount(): number {
  return blockedModels.size;
}
