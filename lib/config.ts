export function getFtcApiKey(): string | undefined {
  return process.env.FTC_API_KEY || process.env.DATA_GO_KR_API_KEY;
}

export function getDataGoKrApiKey(): string | undefined {
  return process.env.DATA_GO_KR_API_KEY;
}

export function getKosisApiKey(): string | undefined {
  return process.env.KOSIS_API_KEY;
}

export function getOpenRouterApiKey(): string | undefined {
  return process.env.OPENROUTER_API_KEY;
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:60002';
}

export const FTC_BASE_YEAR = '2024';
