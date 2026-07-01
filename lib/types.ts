export interface BrandMetrics {
  id: string;
  name: string;
  category: string;
  franchiseCount: number;
  directCount: number;
  avgMonthlySales: number; // 만원
  startupCost: number; // 만원
  closureRate: number; // %
  growthRate: number; // % YoY
  regionalDistribution: RegionalDistribution[];
  history: YearlySnapshot[];
}

export interface RegionalDistribution {
  region: string;
  count: number;
  percentage: number;
}

export interface YearlySnapshot {
  year: number;
  franchiseCount: number;
  closedCount: number;
}

export interface CompareResult {
  brands: BrandMetrics[];
  scores: BrandScore[];
  winner: string;
  report: string;
  reportSource?: 'openrouter' | 'rule-based';
  reportModel?: string;
  dataSource?: 'ftc' | 'mock';
}

export interface BrandScore {
  brandId: string;
  brandName: string;
  totalScore: number;
  breakdown: {
    growth: number;
    stability: number;
    revenue: number;
    costEfficiency: number;
    scale: number;
  };
}
