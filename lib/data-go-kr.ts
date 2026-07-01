import { getDataGoKrApiKey, getFtcApiKey } from './config';

type KeySource = 'ftc' | 'portal';

interface FetchOptions {
  keySource?: KeySource;
  timeoutMs?: number;
}

function resolveKey(source: KeySource): string | undefined {
  if (source === 'ftc') return getFtcApiKey();
  return getDataGoKrApiKey();
}

export async function fetchDataGoKr<T = unknown>(
  path: string,
  params: Record<string, string | number | undefined>,
  options: FetchOptions = {}
): Promise<T> {
  const keySource = options.keySource ?? 'ftc';
  const serviceKey = resolveKey(keySource);
  if (!serviceKey) {
    throw new Error('API 인증키가 설정되지 않았습니다.');
  }

  const url = new URL(`https://apis.data.go.kr${path}`);
  url.searchParams.set('serviceKey', serviceKey);
  url.searchParams.set('resultType', 'json');

  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15000);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as T & {
      response?: { header?: { resultCode?: string; resultMsg?: string } };
    };

    const code = data.response?.header?.resultCode;
    if (code && code !== '00' && code !== '0') {
      throw new Error(data.response?.header?.resultMsg ?? `API 오류 (${code})`);
    }

    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function extractItems<T extends Record<string, unknown>>(data: unknown): T[] {
  const body = data as {
    response?: { body?: { items?: T[] | T | { item?: T[] | T } } };
  };
  const items = body.response?.body?.items;
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if ('item' in items) {
    const item = items.item;
    if (Array.isArray(item)) return item as T[];
    if (item) return [item as T];
  }
  return [items as T];
}

export function pickField(item: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const val = item[key];
    if (val !== undefined && val !== null && val !== '') return String(val);
  }
  return '';
}

export function pickNumber(item: Record<string, unknown>, ...keys: string[]): number {
  const raw = pickField(item, ...keys);
  const num = Number(String(raw).replace(/,/g, ''));
  return Number.isFinite(num) ? num : 0;
}
