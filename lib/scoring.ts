import type { BrandMetrics, BrandScore, CompareResult } from './types';
import { chatWithFreeModels } from './openrouter';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalize(value: number, min: number, max: number): number {
  if (max === min) return 50;
  return clamp(((value - min) / (max - min)) * 100, 0, 100);
}

export function calculateScore(brand: BrandMetrics, all: BrandMetrics[]): BrandScore {
  const growthScores = all.map((b) => b.growthRate);
  const closureScores = all.map((b) => -b.closureRate);
  const salesScores = all.map((b) => b.avgMonthlySales);
  const costScores = all.map((b) => -b.startupCost);
  const scaleScores = all.map((b) => b.franchiseCount);

  const growth = normalize(brand.growthRate, Math.min(...growthScores), Math.max(...growthScores));
  const stability = normalize(-brand.closureRate, Math.min(...closureScores), Math.max(...closureScores));
  const revenue = normalize(brand.avgMonthlySales, Math.min(...salesScores), Math.max(...salesScores));
  const costEfficiency = normalize(-brand.startupCost, Math.min(...costScores), Math.max(...costScores));
  const scale = normalize(brand.franchiseCount, Math.min(...scaleScores), Math.max(...scaleScores));

  const totalScore = Math.round(
    growth * 0.25 + stability * 0.25 + revenue * 0.2 + costEfficiency * 0.15 + scale * 0.15
  );

  return {
    brandId: brand.id,
    brandName: brand.name,
    totalScore,
    breakdown: {
      growth: Math.round(growth),
      stability: Math.round(stability),
      revenue: Math.round(revenue),
      costEfficiency: Math.round(costEfficiency),
      scale: Math.round(scale),
    },
  };
}

export function generateRuleBasedReport(brands: BrandMetrics[], scores: BrandScore[]): string {
  if (brands.length === 0) return '비교할 브랜드가 없습니다.';
  if (brands.length === 1) {
    const b = brands[0];
    const s = scores[0];
    return [
      `## ${b.name} 분석 리포트`,
      '',
      `**종합 점수: ${s.totalScore}점**`,
      '',
      `- 가맹점 수: ${b.franchiseCount.toLocaleString()}개 (직영 ${b.directCount}개)`,
      `- 평균 월매출: ${b.avgMonthlySales.toLocaleString()}만원`,
      `- 평균 창업비용: ${b.startupCost.toLocaleString()}만원`,
      `- 연간 증가율: ${b.growthRate > 0 ? '+' : ''}${b.growthRate}%`,
      `- 추정 폐점률: ${b.closureRate}%`,
      '',
      b.growthRate > 10
        ? '가맹점이 빠르게 성장 중입니다. 시장 확장 속도가 빠른 편입니다.'
        : b.growthRate > 0
          ? '안정적으로 성장하고 있습니다.'
          : '가맹점 수가 감소 추세입니다. 신중한 검토가 필요합니다.',
    ].join('\n');
  }

  const top = scores[0];
  const second = scores[1];
  const topBrand = brands.find((b) => b.id === top.brandId)!;
  const secondBrand = brands.find((b) => b.id === second?.brandId);

  const lines = [
    `## 브랜드 비교 AI 리포트`,
    '',
    `### 종합 추천: **${top.brandName}** (${top.totalScore}점)`,
    '',
    `**${top.brandName}** vs **${second?.brandName ?? '비교 대상'}** 비교 결과입니다.`,
    '',
  ];

  if (topBrand.avgMonthlySales > (secondBrand?.avgMonthlySales ?? 0)) {
    lines.push(
      `- **매출**: ${top.brandName}이 월평균 ${topBrand.avgMonthlySales.toLocaleString()}만원으로 더 높습니다.`
    );
  } else if (secondBrand) {
    lines.push(
      `- **매출**: ${secondBrand.name}이 월평균 ${secondBrand.avgMonthlySales.toLocaleString()}만원으로 더 높지만, 종합 점수는 ${top.brandName}이 우수합니다.`
    );
  }

  if (topBrand.closureRate < (secondBrand?.closureRate ?? 999)) {
    lines.push(`- **안정성**: ${top.brandName}의 폐점률(${topBrand.closureRate}%)이 더 낮아 안정적입니다.`);
  }

  if (topBrand.startupCost < (secondBrand?.startupCost ?? 0)) {
    lines.push(
      `- **창업비용**: ${top.brandName}이 ${topBrand.startupCost.toLocaleString()}만원으로 진입 장벽이 낮습니다.`
    );
  } else if (secondBrand) {
    lines.push(
      `- **창업비용**: ${secondBrand.name}(${secondBrand.startupCost.toLocaleString()}만원)보다 ${topBrand.name}(${topBrand.startupCost.toLocaleString()}만원)이 ${topBrand.startupCost - secondBrand.startupCost > 0 ? '높' : '낮'}습니다.`
    );
  }

  lines.push(
    '',
    '### 투자 시 고려사항',
    '- 공정위 정보공개서의 최신 데이터를 반드시 확인하세요.',
    '- 지역별 상권 분석을 병행하면 더 정확한 판단이 가능합니다.',
    '- 폐점률은 공시 데이터 기반 추정치이며, 실제와 차이가 있을 수 있습니다.',
    '',
    '> 본 리포트는 공공데이터 기반 참고 자료이며, 투자 결정의 최종 책임은 창업자 본인에게 있습니다.'
  );

  return lines.join('\n');
}

function buildAiPrompt(brands: BrandMetrics[], scores: BrandScore[]): string {
  const rows = brands.map((b) => {
    const score = scores.find((s) => s.brandId === b.id);
    return [
      `브랜드: ${b.name}`,
      `종합점수: ${score?.totalScore ?? '-'}`,
      `가맹점: ${b.franchiseCount} / 직영: ${b.directCount}`,
      `월매출(만원): ${b.avgMonthlySales}`,
      `창업비(만원): ${b.startupCost}`,
      `증가율: ${b.growthRate}%`,
      `폐점률: ${b.closureRate}%`,
    ].join(', ');
  });

  return [
    '아래 프랜차이즈 브랜드 데이터를 비교 분석해 주세요.',
    '한국어 마크다운으로 작성하고, 종합 추천·강점·약점·창업자 주의사항을 포함하세요.',
    '데이터에 없는 내용은 추측하지 마세요.',
    '',
    rows.join('\n'),
  ].join('\n');
}

export async function compareBrands(brands: BrandMetrics[]): Promise<CompareResult> {
  const scores = brands.map((b) => calculateScore(b, brands)).sort((a, b) => b.totalScore - a.totalScore);
  const winner = scores[0]?.brandName ?? '';
  const fallbackReport = generateRuleBasedReport(brands, scores);

  const ai = await chatWithFreeModels(
    '당신은 프랜차이즈 창업 컨설턴트입니다. 공정위 공시 데이터 기반으로 객관적이고 균형 잡힌 분석 리포트를 작성합니다.',
    buildAiPrompt(brands, scores)
  );

  return {
    brands,
    scores,
    winner,
    report: ai?.content ?? fallbackReport,
    reportSource: ai ? 'openrouter' : 'rule-based',
    reportModel: ai?.model,
  };
}
