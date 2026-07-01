import { getKosisApiKey } from './config';

/** KOSIS API — 지역 경제·인구 보조 데이터 (선택) */
export async function fetchKosisStat(params: {
  orgId: string;
  tblId: string;
  objL1: string;
  itmId: string;
  prdSe: string;
  startPrdDe?: string;
  endPrdDe?: string;
}): Promise<unknown> {
  const apiKey = getKosisApiKey();
  if (!apiKey) return null;

  const url = new URL('https://kosis.kr/openapi/statisticsData.do');
  url.searchParams.set('method', 'getList');
  url.searchParams.set('apiKey', apiKey);
  url.searchParams.set('format', 'json');
  url.searchParams.set('jsonVD', 'Y');
  url.searchParams.set('prdSe', params.prdSe);
  url.searchParams.set('orgId', params.orgId);
  url.searchParams.set('tblId', params.tblId);
  url.searchParams.set('objL1', params.objL1);
  url.searchParams.set('itmId', params.itmId);
  if (params.startPrdDe) url.searchParams.set('startPrdDe', params.startPrdDe);
  if (params.endPrdDe) url.searchParams.set('endPrdDe', params.endPrdDe);

  const res = await fetch(url.toString(), { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`KOSIS HTTP ${res.status}`);
  return res.json();
}

export function isKosisConfigured(): boolean {
  return Boolean(getKosisApiKey());
}
