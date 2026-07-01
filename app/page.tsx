'use client';

import { useCallback, useEffect, useState } from 'react';
import type { BrandMetrics, CompareResult } from '@/lib/types';

export default function HomePage() {
  const [brands, setBrands] = useState<BrandMetrics[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/brands')
      .then((r) => r.json())
      .then((data) => setBrands(data.brands ?? []))
      .catch(() => setError('브랜드 목록을 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, []);

  const toggleBrand = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
    setResult(null);
  };

  const handleCompare = useCallback(async () => {
    if (selected.length < 2) return;
    setComparing(true);
    setError(null);
    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brandIds: selected }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? '비교 실패');
      }
      setResult(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : '오류 발생');
    } finally {
      setComparing(false);
    }
  }, [selected]);

  const selectedNames = selected
    .map((id) => brands.find((b) => b.id === id)?.name)
    .filter(Boolean);

  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <div className="logo">
            프랜차이즈<span>분석기</span>
          </div>
          <span className="badge">공정위 · KOSIS · 국토부</span>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <h1>컴포즈 vs 메가커피, 데이터로 비교하세요</h1>
          <p>
            폐점률, 가맹점 증가율, 평균매출, 창업비용을 한눈에 비교하고 AI 리포트를 받아보세요.
          </p>
        </section>

        <section className="card">
          <h2>브랜드 선택 (2~4개)</h2>
          {loading ? (
            <p className="loading">불러오는 중...</p>
          ) : (
            <div className="brand-grid">
              {brands.map((brand) => (
                <button
                  key={brand.id}
                  type="button"
                  className={`brand-chip ${selected.includes(brand.id) ? 'selected' : ''}`}
                  onClick={() => toggleBrand(brand.id)}
                >
                  <span className="name">{brand.name}</span>
                  <span className="meta">
                    가맹 {brand.franchiseCount.toLocaleString()} · 월매출 {brand.avgMonthlySales.toLocaleString()}만
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {selected.length > 0 && (
          <div className="compare-bar">
            <div className="selected-tags">
              {selectedNames.map((name, i) => (
                <span key={selected[i]} className="tag">
                  {name}
                  <button type="button" onClick={() => toggleBrand(selected[i])} aria-label="제거">
                    ×
                  </button>
                </span>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={selected.length < 2 || comparing}
              onClick={handleCompare}
            >
              {comparing ? '분석 중...' : `${selected.length}개 브랜드 비교하기`}
            </button>
          </div>
        )}

        {error && <div className="error">{error}</div>}

        {result && (
          <>
            <section className="card">
              <h2>종합 점수</h2>
              <div className="score-grid">
                {result.scores.map((score, idx) => (
                  <div key={score.brandId} className={`score-card ${idx === 0 ? 'winner' : ''}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <strong>{score.brandName}</strong>
                      {idx === 0 && (
                        <span style={{ color: 'var(--success)', fontSize: '0.8rem' }}>추천</span>
                      )}
                    </div>
                    <div className="score-num">{score.totalScore}</div>
                    <div className="score-bar">
                      <div className="score-bar-fill" style={{ width: `${score.totalScore}%` }} />
                    </div>
                    <div style={{ marginTop: 12, fontSize: '0.8rem', color: 'var(--muted)' }}>
                      성장 {score.breakdown.growth} · 안정 {score.breakdown.stability} · 매출{' '}
                      {score.breakdown.revenue}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card">
              <h2>핵심 지표 비교</h2>
              <table className="metrics-table">
                <thead>
                  <tr>
                    <th>지표</th>
                    {result.brands.map((b) => (
                      <th key={b.id}>{b.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <MetricRow label="가맹점 수" brands={result.brands} get={(b) => `${b.franchiseCount.toLocaleString()}개`} />
                  <MetricRow label="직영점" brands={result.brands} get={(b) => `${b.directCount}개`} />
                  <MetricRow label="평균 월매출" brands={result.brands} get={(b) => `${b.avgMonthlySales.toLocaleString()}만원`} />
                  <MetricRow label="창업비용" brands={result.brands} get={(b) => `${b.startupCost.toLocaleString()}만원`} />
                  <MetricRow label="증가율" brands={result.brands} get={(b) => `${b.growthRate > 0 ? '+' : ''}${b.growthRate}%`} />
                  <MetricRow label="폐점률" brands={result.brands} get={(b) => `${b.closureRate}%`} />
                </tbody>
              </table>
            </section>

            <section className="card">
              <h2>지역별 분포</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
                {result.brands.map((brand) => (
                  <div key={brand.id}>
                    <strong style={{ display: 'block', marginBottom: 12 }}>{brand.name}</strong>
                    <div className="region-bars">
                      {brand.regionalDistribution.slice(0, 5).map((r) => (
                        <div key={r.region} className="region-row">
                          <span>{r.region}</span>
                          <div className="region-bar-bg">
                            <div className="region-bar-fill" style={{ width: `${r.percentage}%` }} />
                          </div>
                          <span style={{ textAlign: 'right', color: 'var(--muted)' }}>{r.percentage}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card">
              <h2>AI 분석 리포트</h2>
              {result.reportSource && (
                <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 12 }}>
                  {result.reportSource === 'openrouter'
                    ? `OpenRouter 무료 모델${result.reportModel ? ` · ${result.reportModel}` : ''}`
                    : '규칙 기반 리포트 (OpenRouter 미사용)'}
                  {result.dataSource && ` · 데이터: ${result.dataSource === 'ftc' ? '공정위 API' : '샘플'}`}
                </p>
              )}
              <div className="report-box">{result.report}</div>
            </section>
          </>
        )}
      </main>

      <footer className="footer container">
        월 19,000원 · 공공데이터 기반 프랜차이즈 투자 분석 · MVP 데모
      </footer>
    </>
  );
}

function MetricRow({
  label,
  brands,
  get,
}: {
  label: string;
  brands: BrandMetrics[];
  get: (b: BrandMetrics) => string;
}) {
  return (
    <tr>
      <td>{label}</td>
      {brands.map((b) => (
        <td key={b.id}>{get(b)}</td>
      ))}
    </tr>
  );
}
