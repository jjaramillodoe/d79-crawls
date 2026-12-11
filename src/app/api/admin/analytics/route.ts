import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/auth';
import { ANALYTICS_SOURCES, getAnalytics, type AnalyticsSource } from '@/lib/analytics';

export const dynamic = 'force-dynamic';

/** GET ?source=current|2026 */
export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const source = new URL(request.url).searchParams.get('source') ?? 'current';
  if (!ANALYTICS_SOURCES.includes(source as AnalyticsSource)) {
    return NextResponse.json({ message: 'Unknown source' }, { status: 400 });
  }
  try {
    return NextResponse.json(await getAnalytics(source as AnalyticsSource));
  } catch (error) {
    console.error('Analytics: failed to load:', error);
    return NextResponse.json({ message: 'Failed to load analytics' }, { status: 500 });
  }
}
