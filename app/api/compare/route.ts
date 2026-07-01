import { NextResponse } from 'next/server';
import { getBrandById } from '@/lib/ftc-api';
import { compareBrands } from '@/lib/scoring';
import type { BrandMetrics } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const ids: string[] = body.brandIds ?? [];

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'brandIds 배열이 필요합니다.' }, { status: 400 });
    }
    if (ids.length > 4) {
      return NextResponse.json({ error: '최대 4개까지 비교 가능합니다.' }, { status: 400 });
    }

    const brands = (await Promise.all(ids.map((id) => getBrandById(id)))).filter(
      (b): b is BrandMetrics => Boolean(b)
    );
    if (brands.length === 0) {
      return NextResponse.json({ error: '유효한 브랜드를 찾을 수 없습니다.' }, { status: 404 });
    }

    const hasKey = Boolean(process.env.FTC_API_KEY || process.env.DATA_GO_KR_API_KEY);
    const result = await compareBrands(brands);
    return NextResponse.json({
      ...result,
      dataSource: hasKey ? 'ftc' : 'mock',
    });
  } catch {
    return NextResponse.json({ error: '요청 처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
