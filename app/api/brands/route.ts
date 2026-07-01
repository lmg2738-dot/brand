import { NextResponse } from 'next/server';
import { searchBrands } from '@/lib/ftc-api';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') ?? undefined;
  const category = searchParams.get('category') ?? undefined;

  const { brands, source } = await searchBrands(query, category);
  return NextResponse.json({ brands, source });
}
