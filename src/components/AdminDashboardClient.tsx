'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, RefreshCw } from 'lucide-react';
import type {
  AnalyticsBucket,
  AnalyticsRange,
  AnalyticsRankItem,
  AnalyticsSummary,
  KpiMetric,
} from '@/lib/analytics';
import type { GscSummary } from '@/lib/gsc';

export interface AdminContentStats {
  totalGames: number;
  totalShows: number;
  publishedArticles: number;
  heldArticles: number;
  activeDeals: number;
  activeCodes: number;
  upcomingEvents: number;
  sitemapPages: number;
  lastBuildAt: string | null;
}

export interface AdminArticleItem {
  id: number;
  slug: string;
  title: string;
  publishedAt: string;
  articleType: string;
  isOriginal: boolean;
  status: string;
  qualityScore: number;
  qualityNotes: string;
}

interface AdminDashboardClientProps {
  initialAnalytics: AnalyticsSummary;
  initialGsc: GscSummary;
  initialGscNotice?: string | null;
  initialContentStats: AdminContentStats;
  initialArticles: AdminArticleItem[];
}

const RANGE_OPTIONS: Array<{ value: AnalyticsRange; label: string }> = [
  { value: '1h', label: '1시간' },
  { value: '6h', label: '6시간' },
  { value: '24h', label: '24시간' },
  { value: '7d', label: '7일' },
  { value: '30d', label: '30일' },
];

function formatNumberKo(n: number): string {
  return new Intl.NumberFormat('ko-KR').format(n);
}

function formatKstDateTime(iso: string | null): string {
  if (!iso) return '기록 없음';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

function DeltaBadge({ metric }: { metric: KpiMetric }) {
  if (metric.deltaPct === null) {
    return <span className="text-[11px] font-medium text-slate-400">—</span>;
  }
  if (metric.deltaPct > 0) {
    return (
      <span className="text-[11px] font-semibold text-emerald-600">
        ▲ {metric.deltaPct}%
      </span>
    );
  }
  if (metric.deltaPct < 0) {
    return (
      <span className="text-[11px] font-semibold text-rose-500">
        ▼ {Math.abs(metric.deltaPct)}%
      </span>
    );
  }
  return <span className="text-[11px] font-medium text-slate-400">0%</span>;
}

function HourlyComboChart({ buckets }: { buckets: AnalyticsBucket[] }) {
  const width = 920;
  const height = 240;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(
    1,
    ...buckets.map((b) => Math.max(b.views, b.visitors))
  );
  const niceMax = maxVal <= 4 ? 4 : Math.ceil(maxVal / 2) * 2;
  const slotW = chartW / Math.max(1, buckets.length);
  const barW = Math.min(34, Math.max(10, slotW * 0.56));

  const points = buckets
    .map((b, i) => {
      const cx = padLeft + i * slotW + slotW / 2;
      const cy = padTop + chartH - (b.visitors / niceMax) * chartH;
      return `${cx},${cy}`;
    })
    .join(' ');

  const labelStep = buckets.length > 10 ? 2 : 1;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[600px] h-auto"
        role="img"
        aria-label="시간대별 조회수 및 방문자 차트"
      >
        {/* Y-axis baseline and top grid */}
        <line
          x1={padLeft}
          y1={padTop}
          x2={width - padRight}
          y2={padTop}
          stroke="#e2e8f0"
          strokeDasharray="4 4"
        />
        <line
          x1={padLeft}
          y1={padTop + chartH / 2}
          x2={width - padRight}
          y2={padTop + chartH / 2}
          stroke="#f1f5f9"
        />
        <line
          x1={padLeft}
          y1={padTop + chartH}
          x2={width - padRight}
          y2={padTop + chartH}
          stroke="#cbd5e1"
        />

        <text
          x={padLeft - 8}
          y={padTop + 4}
          textAnchor="end"
          fontSize="11"
          fill="#64748b"
        >
          {niceMax}
        </text>
        <text
          x={padLeft - 8}
          y={padTop + chartH / 2 + 4}
          textAnchor="end"
          fontSize="11"
          fill="#94a3b8"
        >
          {Math.round(niceMax / 2)}
        </text>
        <text
          x={padLeft - 8}
          y={padTop + chartH + 4}
          textAnchor="end"
          fontSize="11"
          fill="#94a3b8"
        >
          0
        </text>

        {/* Blue Bars: Views */}
        {buckets.map((b, i) => {
          const barH = (b.views / niceMax) * chartH;
          const x = padLeft + i * slotW + (slotW - barW) / 2;
          const y = padTop + chartH - barH;
          return (
            <g key={`${b.label}-${i}`}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(0, barH)}
                rx={4}
                fill="#3b82f6"
                opacity={0.92}
              >
                <title>{`${b.label} — 조회수 ${b.views} / 방문자 ${b.visitors}`}</title>
              </rect>
              {i % labelStep === 0 && (
                <text
                  x={padLeft + i * slotW + slotW / 2}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#64748b"
                >
                  {b.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Orange Line: Visitors */}
        {buckets.length > 1 && (
          <polyline
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={points}
          />
        )}
        {buckets.map((b, i) => {
          if (b.visitors === 0) return null;
          const cx = padLeft + i * slotW + slotW / 2;
          const cy = padTop + chartH - (b.visitors / niceMax) * chartH;
          return <circle key={`pt-${i}`} cx={cx} cy={cy} r="3" fill="#f59e0b" stroke="#fff" strokeWidth="1" />;
        })}
      </svg>

      <div className="mt-2 flex items-center gap-4 text-xs text-slate-600 pl-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#3b82f6]" />
          조회수
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#f59e0b]" />
          방문자
        </span>
      </div>
    </div>
  );
}

function RankingCard({
  title,
  items,
  linkable = false,
  emptyMessage = '아직 수집된 방문 데이터가 없습니다.',
}: {
  title: string;
  items: AnalyticsRankItem[];
  linkable?: boolean;
  emptyMessage?: string;
}) {
  const maxCount = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <h3 className="mb-3.5 text-sm font-bold text-slate-900">{title}</h3>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">
          {emptyMessage}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item, idx) => {
            const widthPct = Math.max(4, Math.round((item.count / maxCount) * 100));
            return (
              <li key={`${item.label}-${idx}`} className="space-y-1">
                <div className="flex items-center justify-between gap-3 text-xs">
                  {linkable && item.sublabel ? (
                    <Link
                      href={item.sublabel}
                      target="_blank"
                      className="truncate font-medium text-slate-700 hover:text-blue-600"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span className="truncate font-medium text-slate-700">{item.label}</span>
                  )}
                  <span className="shrink-0 tabular-nums text-slate-500">
                    <strong className="font-semibold text-slate-900 mr-1.5">{item.count}</strong>
                    {item.pct}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function AdminDashboardClient({
  initialAnalytics,
  initialGsc,
  initialGscNotice = null,
  initialContentStats,
  initialArticles,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [range, setRange] = useState<AnalyticsRange>(initialAnalytics.range);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(initialAnalytics);
  const [gsc, setGsc] = useState<GscSummary>(initialGsc);
  const [contentStats, setContentStats] = useState<AdminContentStats>(initialContentStats);
  const [articles, setArticles] = useState<AdminArticleItem[]>(initialArticles);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem('ft_admin', '1');
    } catch {
      // Ignore storage access errors
    }
  }, []);

  async function loadRange(nextRange: AnalyticsRange) {
    setRange(nextRange);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?range=${nextRange}`, { cache: 'no-store' });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        analytics: AnalyticsSummary;
        gsc: GscSummary;
        contentStats: AdminContentStats;
        articles: AdminArticleItem[];
      };
      setAnalytics(data.analytics);
      setGsc(data.gsc);
      setContentStats(data.contentStats);
      setArticles(data.articles);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.refresh();
  }

  const kpiCards = [
    { label: '조회수', display: formatNumberKo(analytics.kpis.views.value), metric: analytics.kpis.views },
    { label: '방문자', display: formatNumberKo(analytics.kpis.visitors.value), metric: analytics.kpis.visitors },
    { label: '방문 횟수', display: formatNumberKo(analytics.kpis.sessions.value), metric: analytics.kpis.sessions },
    { label: '방문당 페이지', display: String(analytics.kpis.pagesPerSession.value), metric: analytics.kpis.pagesPerSession },
    { label: '한 페이지만 보고 나감', display: `${analytics.kpis.bounceRate.value}%`, metric: analytics.kpis.bounceRate },
    { label: '처음 온 방문', display: `${analytics.kpis.newVisitorRate.value}%`, metric: analytics.kpis.newVisitorRate },
  ];

  const storageLabel =
    analytics.storageMode === 'upstash-redis'
      ? '영구 저장소 (Upstash Redis)'
      : analytics.storageMode === 'sqlite-local'
        ? '로컬 DB (SQLite)'
        : '실시간 임시 저장소 (인메모리)';

  const gscNoticeInfo: { tone: 'success' | 'warn' | 'error'; text: string } | null = (() => {
    switch (initialGscNotice) {
      case 'connected':
        return {
          tone: 'success',
          text: 'Google Search Console 연결이 완료되어 로컬 .env.local에 저장되었습니다!',
        };
      case 'local_required':
        return {
          tone: 'warn',
          text: '실사이트(fatetide.fun)에서는 보안상 토큰 파일 자동 저장이 불가합니다. http://localhost:3000/admin 에서 한 번만 다시 연결해 주세요.',
        };
      case 'denied':
        return {
          tone: 'warn',
          text: 'Google 권한 승인이 취소되었습니다. 다시 시도해 주세요.',
        };
      case 'invalid_state':
        return {
          tone: 'error',
          text: '보안 상태 확인(state)에 실패했습니다. 새로고침 후 다시 연결해 주세요.',
        };
      case 'token_error':
        return {
          tone: 'error',
          text: 'Google 인증 토큰 교환 중 오류가 발생했습니다. 다시 연결해 주세요.',
        };
      case 'no_refresh_token':
        return {
          tone: 'error',
          text: 'Google에서 재사용 토큰(refresh_token)을 받지 못했습니다. 다시 연결해 주세요.',
        };
      case 'missing_config':
        return {
          tone: 'error',
          text: 'GSC_OAUTH_CLIENT_ID 또는 GSC_OAUTH_CLIENT_SECRET 환경변수가 누락되어 있습니다.',
        };
      default:
        return null;
    }
  })();

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              관리자
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm">
                FateTide (fatetide.fun)
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600">
                {storageLabel}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              지금 접속 중 {analytics.activeNow}명 (최근 30분)
            </span>
            <button
              type="button"
              onClick={() => loadRange(range)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              새로고침
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              로그아웃
            </button>
          </div>
        </div>

        {/* Range Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => loadRange(opt.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                range === opt.value
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Main Combo Chart Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              시간대별 조회수 · 방문자
            </h2>
            {loading && <span className="text-xs text-blue-600 font-medium">불러오는 중...</span>}
          </div>
          <HourlyComboChart buckets={analytics.buckets} />
        </section>

        {/* 6 KPI Cards */}
        <section className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {kpiCards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-1.5"
              >
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                  {card.display}
                </p>
                <div>
                  <DeltaBadge metric={card.metric} />
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 pl-1">
            ▲▼는 바로 앞 같은 기간과 비교한 값이에요.
          </p>
        </section>

        {/* 3x2 Ranking Cards */}
        <section className="grid gap-4 md:grid-cols-2">
          <RankingCard title="많이 본 페이지" items={analytics.topPages} linkable />
          <RankingCard title="들어온 첫 페이지" items={analytics.entryPages} linkable />
          <RankingCard title="국가" items={analytics.countries} />
          <RankingCard title="유입 경로" items={analytics.referrers} />
          <RankingCard title="브라우저" items={analytics.browsers} />
          <RankingCard title="운영체제" items={analytics.operatingSystems} />
        </section>

        {/* Keyword Ranking Row */}
        <section className="grid gap-4 md:grid-cols-2">
          <RankingCard
            title="사이트 내 인기 검색어"
            items={analytics.siteSearchKeywords}
            linkable
            emptyMessage="아직 사이트 내 검색 기록이 없습니다."
          />
          <RankingCard
            title="외부 유입·캠페인 키워드"
            items={analytics.inboundKeywords}
            emptyMessage="UTM(utm_term) 또는 외부 검색 파라미터 유입 시 자동 집계됩니다."
          />
        </section>

        {/* Google Search Console Top 20 Queries */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                구글 유입 검색어 TOP 20 (Search Console)
              </h2>
              <p className="text-[11px] text-slate-500">
                조회 기간: {gsc.startDate} ~ {gsc.endDate} · 속성: {gsc.siteUrl}
              </p>
            </div>
            <div>
              {gsc.status === 'connected' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  연동됨
                </span>
              )}
              {gsc.status === 'oauth_ready' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-[11px] font-semibold text-blue-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                  연결 준비됨
                </span>
              )}
              {gsc.status === 'not_configured' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-600">
                  연동 대기
                </span>
              )}
              {gsc.status === 'invalid_key_type' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-semibold text-amber-700">
                  키 형식 확인 필요
                </span>
              )}
              {gsc.status === 'error' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-[11px] font-semibold text-rose-700">
                  연결 오류
                </span>
              )}
            </div>
          </div>

          {gscNoticeInfo && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                gscNoticeInfo.tone === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : gscNoticeInfo.tone === 'warn'
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {gscNoticeInfo.text}
            </div>
          )}

          {gsc.status === 'connected' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">총 클릭수</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {formatNumberKo(gsc.totalClicks)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">총 노출수</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {formatNumberKo(gsc.totalImpressions)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">평균 클릭률</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {gsc.avgCtr}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">평균 순위</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {gsc.avgPosition > 0 ? `${gsc.avgPosition}위` : '—'}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-3 font-semibold whitespace-nowrap">순위</th>
                      <th className="py-2.5 pr-4 font-semibold">검색어</th>
                      <th className="py-2.5 pr-4 font-semibold text-right whitespace-nowrap">클릭수</th>
                      <th className="py-2.5 pr-4 font-semibold text-right whitespace-nowrap">노출수</th>
                      <th className="py-2.5 pr-4 font-semibold text-right whitespace-nowrap">클릭률</th>
                      <th className="py-2.5 font-semibold text-right whitespace-nowrap">평균 순위</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {gsc.queries.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400 leading-relaxed">
                          아직 집계된 구글 검색어 데이터가 없습니다. 신규 도메인은 Google Search Console
                          반영까지 보통 1~3일 정도 소요됩니다.
                        </td>
                      </tr>
                    ) : (
                      gsc.queries.map((q, idx) => (
                        <tr key={`${q.query}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-3 text-slate-400 font-semibold tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 pr-4 font-medium text-slate-800">{q.query}</td>
                          <td className="py-2.5 pr-4 text-right font-semibold text-blue-600 tabular-nums">
                            {formatNumberKo(q.clicks)}
                          </td>
                          <td className="py-2.5 pr-4 text-right text-slate-600 tabular-nums">
                            {formatNumberKo(q.impressions)}
                          </td>
                          <td className="py-2.5 pr-4 text-right text-slate-600 tabular-nums">
                            {q.ctr}%
                          </td>
                          <td className="py-2.5 text-right text-slate-600 tabular-nums">
                            {q.position}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : gsc.status === 'oauth_ready' ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-700">
              <div className="space-y-1 leading-relaxed">
                <p className="font-bold text-slate-900">
                  Google OAuth 설정이 준비되었습니다.
                </p>
                <p className="text-slate-600">
                  아래 버튼을 눌러 <strong>fatetide.fun</strong> 소유자 Google 계정으로 읽기 권한을 승인하면
                  구글 유입 검색어 TOP 20 표가 즉시 활성화됩니다.
                </p>
              </div>
              <a
                href="/api/admin/gsc/oauth/start"
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition"
              >
                Google 계정으로 Search Console 연결
              </a>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
              {gsc.errorMessage ? (
                <p className="font-semibold text-rose-700">{gsc.errorMessage}</p>
              ) : (
                <p className="font-semibold text-slate-800">
                  구글 검색어 TOP 20을 불러오려면 Google Search Console 연동이 필요합니다.
                </p>
              )}
              <ol className="list-decimal list-inside space-y-1 text-slate-600">
                <li>
                  Google Cloud Console에서 <strong>OAuth 2.0 클라이언트 ID</strong>를 생성해{' '}
                  <code className="font-mono text-[11px]">GSC_OAUTH_CLIENT_ID</code> ·{' '}
                  <code className="font-mono text-[11px]">GSC_OAUTH_CLIENT_SECRET</code> 환경변수를 등록하고
                  Google 계정 연결을 완료합니다.
                </li>
                <li>
                  또는 기존 서비스 계정 JSON 키를 사용하는 경우{' '}
                  <code className="font-mono text-[11px]">GSC_SERVICE_ACCOUNT_JSON</code> 환경변수와 Search Console
                  사용자 권한으로 연동할 수 있습니다.
                </li>
              </ol>
            </div>
          )}
        </section>

        {/* Recent 20 Views */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">최근 조회 20건</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">시각</th>
                  <th className="py-2.5 pr-4 font-semibold">페이지</th>
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">유입</th>
                  <th className="py-2.5 font-semibold whitespace-nowrap">국가·기기</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.recentViews.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      아직 최근 방문 기록이 없습니다. 공개 페이지를 방문하면 실시간으로 표시됩니다.
                    </td>
                  </tr>
                ) : (
                  analytics.recentViews.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-4 text-slate-500 whitespace-nowrap tabular-nums">
                        {row.timeLabel}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-slate-800 max-w-md">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <Link href={row.path} target="_blank" className="truncate hover:text-blue-600">
                            {row.pageTitle}
                          </Link>
                          {row.searchKeyword && (
                            <span className="shrink-0 rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                              {row.keywordSource === 'site-search' ? '검색' : '키워드'}: {row.searchKeyword}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600 whitespace-nowrap">
                        {row.referrer}
                      </td>
                      <td className="py-2.5 text-slate-500 whitespace-nowrap">
                        {row.countryDevice}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Content Status */}
        <section className="space-y-3 pt-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-base font-bold text-slate-900">콘텐츠 현황</h2>
            <span className="text-xs text-slate-500">
              (마지막 업데이트 {formatKstDateTime(contentStats.lastBuildAt)})
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">추적 게임</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatNumberKo(contentStats.totalGames)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                시리즈 {formatNumberKo(contentStats.totalShows)}개 포함
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">발행 완료</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatNumberKo(contentStats.publishedArticles)}
              </p>
              <p className="mt-1 text-[11px] text-emerald-600 font-medium">자동 품질 검증 통과</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">검토 대기</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatNumberKo(contentStats.heldArticles)}
              </p>
              <p className="mt-1 text-[11px] text-amber-600">품질 보류 항목</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">예정 방영 · PC 특가</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatNumberKo(contentStats.upcomingEvents)} · {formatNumberKo(contentStats.activeDeals)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                리딤코드 {formatNumberKo(contentStats.activeCodes)}개 활성
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">사이트맵 페이지</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatNumberKo(contentStats.sitemapPages)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Google 제출 대상</p>
            </div>
          </div>
        </section>

        {/* Published Content Table */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">발행 콘텐츠 목록</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">날짜</th>
                  <th className="py-2.5 pr-4 font-semibold">제목</th>
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">유형</th>
                  <th className="py-2.5 font-semibold whitespace-nowrap">상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {articles.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 text-slate-500 whitespace-nowrap tabular-nums">
                      {a.publishedAt}
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-800 max-w-lg truncate">
                      {a.status === 'published' ? (
                        <Link
                          href={`/patches/${a.slug}`}
                          target="_blank"
                          className="hover:text-blue-600"
                        >
                          {a.title}
                        </Link>
                      ) : (
                        a.title
                      )}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-slate-600">
                      {a.isOriginal
                        ? '오리지널 가이드'
                        : a.articleType === 'release_brief'
                          ? '공식 뉴스'
                          : '패치 브리핑'}
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      {a.status === 'published' ? (
                        <span className="font-semibold text-emerald-700">발행</span>
                      ) : (
                        <div>
                          <span className="font-semibold text-amber-600">검토 대기</span>
                          <p className="text-[10px] text-slate-400">검사: {a.qualityNotes}</p>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-400 pt-1">
            매일 오전 10시 자동발행 스케줄을 통해 오리지널 장문 가이드와 전용 AI 이미지가 자동 추가됩니다.
          </p>
        </section>

        {analytics.storageMode === 'vercel-memory' && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-4 text-xs text-amber-900 leading-relaxed">
            <strong>알림:</strong> 현재 Vercel 서버리스 임시 메모리 모드로 방문자를 집계 중입니다.
            서버가 재시작되어도 30일 방문 기록을 영구 보관하려면 Vercel 대시보드에서 무료{' '}
            <strong>Upstash Redis</strong>를 연결해 <code className="font-mono">UPSTASH_REDIS_REST_URL</code> ·{' '}
            <code className="font-mono">UPSTASH_REDIS_REST_TOKEN</code> 환경변수를 추가해 주세요.
          </div>
        )}
      </div>
    </div>
  );
}
