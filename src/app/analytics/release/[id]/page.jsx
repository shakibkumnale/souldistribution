'use client';

import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Music,
  Play,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  CorbelKpiTile,
  formatCompactNumber,
  formatInt,
} from '@/components/corbel/CorbelPrimitives';
import { CorbelBarChart, CorbelDonut } from '@/components/corbel/CorbelCharts';

export default function ReleaseAnalyticsPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [release, setRelease] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await fetch(`/api/analytics/release/${id}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch release analytics (${response.status})`);
        }
        const data = await response.json();
        setRelease(data.release);
        setAnalytics(data.analytics);
      } catch (err) {
        console.error('Error loading release analytics:', err);
        setError(err.message || 'An error occurred while fetching data');
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchData();
  }, [id]);

  const streamHistoryItems =
    analytics?.streamHistory?.map((item) => ({
      label: new Date(item.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      value: item.streams || 0,
      secondaryValue: item.downloads || 0,
    })) || [];

  const calculateGrowth = () => {
    if (!analytics?.streamHistory || analytics.streamHistory.length < 2) return 0;
    const firstDay = analytics.streamHistory[0]?.streams || 0;
    const lastDay = analytics.streamHistory[analytics.streamHistory.length - 1]?.streams || 0;
    if (firstDay === 0) return 100;
    return Math.round(((lastDay - firstDay) / firstDay) * 100);
  };

  const growthPercentage = calculateGrowth();

  return (
    <div className="min-h-screen px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/analytics" className="cb-btn cb-btn-sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Analytics</span>
            </Link>
            {release?.slug ? (
              <Link href={`/releases/${release.slug}`} className="cb-btn cb-btn-ink cb-btn-sm">
                <span>View Release Page</span>
              </Link>
            ) : null}
          </div>

          {loading ? (
            <div className="cb-well h-10 w-64 animate-pulse rounded-2xl" />
          ) : (
            <div className="cb-pane flex flex-wrap items-center gap-5 p-6">
              {release?.coverImage ? (
                <img
                  src={release.coverImage}
                  alt={release.title}
                  width={80}
                  height={80}
                  className="h-20 w-20 rounded-2xl border border-[var(--cb-line)] object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <h1 className="break-words text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
                  {release?.title || 'Release Analytics'}
                </h1>
                {release ? (
                  <div className="cb-muted mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                    <Music className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                    <span>
                      {release.artists?.map((a, index) => (
                        <span key={a._id}>
                          <Link
                            href={`/analytics?artist=${a._id}`}
                            className="font-medium underline decoration-[var(--cb-line-2)] underline-offset-4 hover:text-[var(--cb-text)]"
                          >
                            {a.name}
                          </Link>
                          {index < release.artists.length - 1 ? ', ' : ''}
                        </span>
                      ))}
                    </span>
                    <span className="rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--cb-primary-ink)]">
                      {release.type}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </header>

        {error ? (
          <div className="cb-pane flex items-center gap-3 border border-[var(--cb-down)] p-4 text-sm text-[var(--cb-down)]">
            <AlertCircle className="h-4 w-4 flex-none" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--cb-primary)]" />
            <span className="cb-muted ml-3 text-base font-medium">
              Loading release analytics...
            </span>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <CorbelKpiTile
                tone="sky"
                label="Total Streams"
                value={analytics?.totalStreams || 0}
                format={formatCompactNumber}
                subLabel="lifetime plays"
              />
              <CorbelKpiTile
                tone="mint"
                label="Downloads"
                value={analytics?.totalDownloads || 0}
                format={formatCompactNumber}
                subLabel="total downloads"
              />
              <CorbelKpiTile
                tone="lemon"
                label="Growth"
                value={growthPercentage}
                format={(n) => `${n >= 0 ? '+' : ''}${Math.round(n)}%`}
                subLabel="overall report trend"
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="cb-pane p-5 lg:col-span-7">
                {streamHistoryItems.length > 0 ? (
                  <CorbelBarChart
                    title="Stream History"
                    subtitle="Stream count progression over time"
                    items={streamHistoryItems}
                    valueLabel="Streams"
                    secondaryLabel="Downloads"
                    formatValue={formatCompactNumber}
                    formatSecondary={formatCompactNumber}
                    formatAxis={formatCompactNumber}
                  />
                ) : (
                  <div className="flex h-64 items-center justify-center cb-faint text-sm">
                    No historical stream data available
                  </div>
                )}
              </div>

              <div className="cb-pane p-5 lg:col-span-5">
                {analytics?.totalStreams > 0 || analytics?.totalDownloads > 0 ? (
                  <CorbelDonut
                    title="Streams vs Downloads"
                    totalLabel="combined activity"
                    parts={[
                      {
                        label: 'Streams',
                        value: analytics?.totalStreams || 0,
                        color: 'var(--cb-c1)',
                      },
                      {
                        label: 'Downloads',
                        value: analytics?.totalDownloads || 0,
                        color: 'var(--cb-c3)',
                      },
                    ]}
                    totalValue={(analytics?.totalStreams || 0) + (analytics?.totalDownloads || 0)}
                    formatTotal={formatCompactNumber}
                    formatPart={formatInt}
                  />
                ) : (
                  <div className="flex h-64 items-center justify-center cb-faint text-sm">
                    No distribution data available
                  </div>
                )}
              </div>
            </div>

            <div className="cb-pane p-6">
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Latest Report Data</h2>
                <p className="cb-faint text-xs">
                  {analytics?.latestData
                    ? `From ${new Date(analytics.latestData.date).toLocaleDateString()}`
                    : 'No report snapshot available'}
                </p>
              </div>

              {analytics?.latestData ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="cb-well rounded-2xl p-5 space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                      <Play className="h-4 w-4 text-[var(--cb-primary-ink)]" aria-hidden="true" />
                      <span>Streaming Stats</span>
                    </h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="cb-faint">Current Streams</span>
                        <span className="font-semibold">
                          {formatCompactNumber(analytics.latestData.streams.count)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="cb-faint">Catalog Share</span>
                        <span className="font-semibold">
                          {analytics.latestData.streams.percentage}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="cb-faint">Recent Change</span>
                        <span
                          className={`font-semibold ${
                            analytics.latestData.streams.change >= 0
                              ? 'text-[var(--cb-up)]'
                              : 'text-[var(--cb-down)]'
                          }`}
                        >
                          {analytics.latestData.streams.change >= 0 ? '+' : ''}
                          {formatCompactNumber(analytics.latestData.streams.change)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="cb-faint">Change Percentage</span>
                        <span
                          className={`font-semibold ${
                            analytics.latestData.streams.changePercentage >= 0
                              ? 'text-[var(--cb-up)]'
                              : 'text-[var(--cb-down)]'
                          }`}
                        >
                          {analytics.latestData.streams.changePercentage >= 0 ? '+' : ''}
                          {analytics.latestData.streams.changePercentage}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="cb-well rounded-2xl p-5 space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                      <TrendingUp className="h-4 w-4 text-[var(--cb-primary-ink)]" aria-hidden="true" />
                      <span>Download Stats</span>
                    </h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="cb-faint">Current Downloads</span>
                        <span className="font-semibold">
                          {formatCompactNumber(analytics.latestData.downloads.count)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="cb-faint">Catalog Share</span>
                        <span className="font-semibold">
                          {analytics.latestData.downloads.percentage}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="cb-faint">Recent Change</span>
                        <span
                          className={`font-semibold ${
                            analytics.latestData.downloads.change >= 0
                              ? 'text-[var(--cb-up)]'
                              : 'text-[var(--cb-down)]'
                          }`}
                        >
                          {analytics.latestData.downloads.change >= 0 ? '+' : ''}
                          {formatCompactNumber(analytics.latestData.downloads.change)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="cb-faint">Change Percentage</span>
                        <span
                          className={`font-semibold ${
                            analytics.latestData.downloads.changePercentage >= 0
                              ? 'text-[var(--cb-up)]'
                              : 'text-[var(--cb-down)]'
                          }`}
                        >
                          {analytics.latestData.downloads.changePercentage >= 0 ? '+' : ''}
                          {analytics.latestData.downloads.changePercentage}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center cb-faint text-sm">
                  No report data available for this release
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
