import type { BrandMetrics } from './types';

/** 공정위 가맹정보 기반 샘플 데이터 (API 키 없을 때 fallback) */
export const MOCK_BRANDS: BrandMetrics[] = [
  {
    id: 'compose',
    name: '컴포즈커피',
    category: '커피',
    franchiseCount: 4850,
    directCount: 12,
    avgMonthlySales: 2850,
    startupCost: 8500,
    closureRate: 4.2,
    growthRate: 18.5,
    regionalDistribution: [
      { region: '서울', count: 620, percentage: 12.8 },
      { region: '경기', count: 980, percentage: 20.2 },
      { region: '부산', count: 410, percentage: 8.5 },
      { region: '대구', count: 320, percentage: 6.6 },
      { region: '인천', count: 280, percentage: 5.8 },
      { region: '기타', count: 2240, percentage: 46.1 },
    ],
    history: [
      { year: 2022, franchiseCount: 3200, closedCount: 95 },
      { year: 2023, franchiseCount: 3950, closedCount: 142 },
      { year: 2024, franchiseCount: 4520, closedCount: 168 },
      { year: 2025, franchiseCount: 4850, closedCount: 204 },
    ],
  },
  {
    id: 'mega',
    name: '메가MGC커피',
    category: '커피',
    franchiseCount: 3680,
    directCount: 8,
    avgMonthlySales: 2650,
    startupCost: 9200,
    closureRate: 5.8,
    growthRate: 12.3,
    regionalDistribution: [
      { region: '서울', count: 480, percentage: 13.0 },
      { region: '경기', count: 720, percentage: 19.6 },
      { region: '부산', count: 350, percentage: 9.5 },
      { region: '대구', count: 290, percentage: 7.9 },
      { region: '인천', count: 210, percentage: 5.7 },
      { region: '기타', count: 1630, percentage: 44.3 },
    ],
    history: [
      { year: 2022, franchiseCount: 2650, closedCount: 118 },
      { year: 2023, franchiseCount: 3100, closedCount: 156 },
      { year: 2024, franchiseCount: 3420, closedCount: 178 },
      { year: 2025, franchiseCount: 3680, closedCount: 213 },
    ],
  },
  {
    id: 'paik',
    name: '빽다방',
    category: '커피',
    franchiseCount: 4120,
    directCount: 15,
    avgMonthlySales: 3100,
    startupCost: 11000,
    closureRate: 3.5,
    growthRate: 8.2,
    regionalDistribution: [
      { region: '서울', count: 550, percentage: 13.3 },
      { region: '경기', count: 850, percentage: 20.6 },
      { region: '부산', count: 380, percentage: 9.2 },
      { region: '대구', count: 310, percentage: 7.5 },
      { region: '인천', count: 250, percentage: 6.1 },
      { region: '기타', count: 1780, percentage: 43.3 },
    ],
    history: [
      { year: 2022, franchiseCount: 3580, closedCount: 88 },
      { year: 2023, franchiseCount: 3780, closedCount: 102 },
      { year: 2024, franchiseCount: 3950, closedCount: 115 },
      { year: 2025, franchiseCount: 4120, closedCount: 144 },
    ],
  },
  {
    id: 'ediya',
    name: '이디야커피',
    category: '커피',
    franchiseCount: 3250,
    directCount: 45,
    avgMonthlySales: 3400,
    startupCost: 12500,
    closureRate: 2.8,
    growthRate: 5.1,
    regionalDistribution: [
      { region: '서울', count: 520, percentage: 16.0 },
      { region: '경기', count: 680, percentage: 20.9 },
      { region: '부산', count: 290, percentage: 8.9 },
      { region: '대구', count: 240, percentage: 7.4 },
      { region: '인천', count: 200, percentage: 6.2 },
      { region: '기타', count: 1320, percentage: 40.6 },
    ],
    history: [
      { year: 2022, franchiseCount: 2980, closedCount: 62 },
      { year: 2023, franchiseCount: 3080, closedCount: 72 },
      { year: 2024, franchiseCount: 3160, closedCount: 78 },
      { year: 2025, franchiseCount: 3250, closedCount: 91 },
    ],
  },
  {
    id: 'gongcha',
    name: '공차',
    category: '음료',
    franchiseCount: 1580,
    directCount: 22,
    avgMonthlySales: 2200,
    startupCost: 7800,
    closureRate: 7.2,
    growthRate: -2.5,
    regionalDistribution: [
      { region: '서울', count: 280, percentage: 17.7 },
      { region: '경기', count: 350, percentage: 22.2 },
      { region: '부산', count: 120, percentage: 7.6 },
      { region: '대구', count: 95, percentage: 6.0 },
      { region: '인천', count: 110, percentage: 7.0 },
      { region: '기타', count: 625, percentage: 39.5 },
    ],
    history: [
      { year: 2022, franchiseCount: 1720, closedCount: 145 },
      { year: 2023, franchiseCount: 1650, closedCount: 132 },
      { year: 2024, franchiseCount: 1600, closedCount: 118 },
      { year: 2025, franchiseCount: 1580, closedCount: 114 },
    ],
  },
];

export function getBrandById(id: string): BrandMetrics | undefined {
  return MOCK_BRANDS.find((b) => b.id === id);
}

export function searchBrands(query?: string, category?: string): BrandMetrics[] {
  let results = MOCK_BRANDS;
  if (category) {
    results = results.filter((b) => b.category === category);
  }
  if (query) {
    const q = query.toLowerCase();
    results = results.filter(
      (b) => b.name.toLowerCase().includes(q) || b.category.toLowerCase().includes(q)
    );
  }
  return results;
}
