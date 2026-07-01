import { FTC_BASE_YEAR } from './config';
import { extractItems, fetchDataGoKr, pickField, pickNumber } from './data-go-kr';
import { MOCK_BRANDS, getBrandById as getMockBrandById, searchBrands as searchMockBrands } from './mock-data';
import type { BrandMetrics, RegionalDistribution, YearlySnapshot } from './types';

const BRAND_LIST_PATH = '/1130000/FranchiseInformationService2/getBrandList';
const FRCS_DROP_PATH = '/1130000/FftcBrandFrcsDropInfo3_Service/getBrandFrcsStats';
const AVG_SALES_PATH = '/1130000/FftcBrandFrcsUnitAvrSalInfo3_Service/getBrandFrcsUnitAvrSal';
const STARTUP_COST_PATH = '/1130000/FftcBrandFrcsJngAmtInfo3_Service/getBrandFrcsJngAmt';
const REGION_DIST_PATH = '/1130000/FftcBrandRgnFrcsFlctnStatService/getBrandRgnFrcsFlctnStat';

export interface FtcBrandSummary {
  brndMngNo: string;
  brndNm: string;
  indutyLclsNm: string;
  jngBizCrtraYr: string;
}

function slugId(brndMngNo: string, brndNm: string): string {
  return brndMngNo || brndNm.replace(/\s+/g, '-').toLowerCase();
}

function categoryFromName(lcls: string, mcls?: string): string {
  const text = `${lcls} ${mcls ?? ''}`;
  if (/커피|카페|음료/.test(text)) return '커피';
  if (/음식|외식|치킨|피자|분식/.test(text)) return '외식';
  return lcls || '기타';
}

export async function searchFtcBrands(
  query?: string,
  category?: string
): Promise<{ brands: BrandMetrics[]; source: 'ftc' | 'mock' }> {
  try {
    const summaries = await fetchAllBrandSummaries(query);
    const limited = summaries.slice(0, 20);
    const metrics = await Promise.all(limited.map((s) => buildBrandMetrics(s)));
    let results = metrics.filter(Boolean) as BrandMetrics[];
    if (category) {
      results = results.filter((b) => b.category === category);
    }
    if (results.length > 0) return { brands: results, source: 'ftc' };
  } catch {
    /* fallback below */
  }
  return { brands: searchMockBrands(query, category), source: 'mock' };
}

export async function getFtcBrandById(id: string): Promise<BrandMetrics | undefined> {
  const mock = getMockBrandById(id);
  if (mock) return mock;

  try {
    const summaries = await fetchAllBrandSummaries();
    const found = summaries.find((s) => slugId(s.brndMngNo, s.brndNm) === id || s.brndMngNo === id);
    if (found) {
      const metrics = await buildBrandMetrics(found);
      if (metrics) return metrics;
    }
  } catch {
    /* fallback */
  }
  return undefined;
}

async function fetchAllBrandSummaries(query?: string): Promise<FtcBrandSummary[]> {
  const all: FtcBrandSummary[] = [];
  const maxPages = query ? 5 : 2;

  for (let page = 1; page <= maxPages; page++) {
    const data = await fetchDataGoKr(BRAND_LIST_PATH, {
      pageNo: page,
      numOfRows: 100,
      jngBizCrtraYr: FTC_BASE_YEAR,
      ...(query ? { brndNm: query } : {}),
    });

    const items = extractItems<Record<string, unknown>>(data);
    if (items.length === 0) break;

    for (const item of items) {
      all.push({
        brndMngNo: pickField(item, 'brndMngNo', 'brandMngNo'),
        brndNm: pickField(item, 'brndNm', 'brandNm'),
        indutyLclsNm: pickField(item, 'indutyLclsNm', 'indutyLclssNm'),
        jngBizCrtraYr: pickField(item, 'jngBizCrtraYr', 'baseYear') || FTC_BASE_YEAR,
      });
    }

    if (items.length < 100) break;
  }

  const q = query?.trim().toLowerCase();
  if (!q) return all;
  return all.filter((b) => b.brndNm.toLowerCase().includes(q));
}

async function buildBrandMetrics(summary: FtcBrandSummary): Promise<BrandMetrics | null> {
  if (!summary.brndNm) return null;

  const [frcsInfo, salesInfo, costInfo, regionInfo] = await Promise.all([
    safeFetch(FRCS_DROP_PATH, { brndMngNo: summary.brndMngNo, jngBizCrtraYr: summary.jngBizCrtraYr }),
    safeFetch(AVG_SALES_PATH, { brndMngNo: summary.brndMngNo, jngBizCrtraYr: summary.jngBizCrtraYr }),
    safeFetch(STARTUP_COST_PATH, { brndMngNo: summary.brndMngNo, jngBizCrtraYr: summary.jngBizCrtraYr }),
    safeFetch(REGION_DIST_PATH, { brndMngNo: summary.brndMngNo, jngBizCrtraYr: summary.jngBizCrtraYr }),
  ]);

  const frcs = frcsInfo[0] ?? {};
  const sales = salesInfo[0] ?? {};
  const cost = costInfo[0] ?? {};

  const franchiseCount = pickNumber(frcs, 'frcsCnt', 'franchiseCnt', 'frcsStorCnt');
  const directCount = pickNumber(frcs, 'dirctCnt', 'directCnt', 'jngCnt');
  const closedCount = pickNumber(frcs, 'clsCnt', 'closeCnt', 'flctnCnt');
  const prevCount = pickNumber(frcs, 'prvyrFrcsCnt', 'prevFrcsCnt');

  const avgMonthlySales = Math.round(
    pickNumber(sales, 'yrAvrgSlamt', 'avrgSlAmt', 'unitAvrSalAmt', 'mmAvrgSlAmt') / 10000
  );
  const startupCost = Math.round(
    (pickNumber(cost, 'smAmt', 'totJngAmt', 'jngAmt') +
      pickNumber(cost, 'gtnAmt', 'grntyAmt') +
      pickNumber(cost, 'etcAmt', 'othAmt')) /
      10000
  );

  const growthRate =
    prevCount > 0 ? Number((((franchiseCount - prevCount) / prevCount) * 100).toFixed(1)) : 0;
  const closureRate =
    prevCount > 0 ? Number(((closedCount / prevCount) * 100).toFixed(1)) : 0;

  const regionalDistribution = buildRegionalDistribution(regionInfo, franchiseCount);
  const history = buildHistory(summary.jngBizCrtraYr, franchiseCount, closedCount, prevCount);

  return {
    id: slugId(summary.brndMngNo, summary.brndNm),
    name: summary.brndNm,
    category: categoryFromName(summary.indutyLclsNm),
    franchiseCount: franchiseCount || pickNumber(frcs, 'frcsStorCnt'),
    directCount,
    avgMonthlySales: avgMonthlySales || pickNumber(sales, 'avrgSlAmt') / 10000,
    startupCost: startupCost || pickNumber(cost, 'totJngAmt') / 10000,
    closureRate,
    growthRate,
    regionalDistribution,
    history,
  };
}

async function safeFetch(
  path: string,
  params: Record<string, string | number | undefined>
): Promise<Record<string, unknown>[]> {
  try {
    const data = await fetchDataGoKr(path, { pageNo: 1, numOfRows: 50, ...params });
    return extractItems<Record<string, unknown>>(data);
  } catch {
    return [];
  }
}

function buildRegionalDistribution(
  items: Record<string, unknown>[],
  total: number
): RegionalDistribution[] {
  if (items.length === 0) {
    return MOCK_BRANDS[0].regionalDistribution.map((r) => ({ ...r, count: 0, percentage: 0 }));
  }

  const mapped = items
    .map((item) => {
      const region = pickField(item, 'rgnNm', 'ctprvnNm', 'regionNm', 'sidoNm') || '기타';
      const count = pickNumber(item, 'frcsCnt', 'cnt', 'storCnt');
      return { region, count };
    })
    .filter((r) => r.region);

  const sum = mapped.reduce((a, b) => a + b.count, 0) || total || 1;
  return mapped.slice(0, 6).map((r) => ({
    ...r,
    percentage: Number(((r.count / sum) * 100).toFixed(1)),
  }));
}

function buildHistory(
  yearStr: string,
  current: number,
  closed: number,
  prev: number
): YearlySnapshot[] {
  const year = Number(yearStr) || Number(FTC_BASE_YEAR);
  return [
    { year: year - 2, franchiseCount: Math.max(prev - closed, 0), closedCount: 0 },
    { year: year - 1, franchiseCount: prev || current, closedCount: closed },
    { year, franchiseCount: current, closedCount: closed },
  ];
}

export async function searchBrands(query?: string, category?: string): Promise<{
  brands: BrandMetrics[];
  source: 'ftc' | 'mock';
}> {
  const hasKey = Boolean(process.env.FTC_API_KEY || process.env.DATA_GO_KR_API_KEY);
  if (!hasKey) {
    return { brands: searchMockBrands(query, category), source: 'mock' };
  }
  return searchFtcBrands(query, category);
}

export async function getBrandById(id: string): Promise<BrandMetrics | undefined> {
  const hasKey = Boolean(process.env.FTC_API_KEY || process.env.DATA_GO_KR_API_KEY);
  if (!hasKey) return getMockBrandById(id);
  return (await getFtcBrandById(id)) ?? getMockBrandById(id);
}
