'use client';

import {
  CorbelHandoff,
  CorbelKpiTile,
  CorbelStaggerGroup,
  CorbelStaggerItem,
  MiniBars,
  SparkLine,
  MiniRing,
  Equalizer,
  formatCompactNumber,
  formatInt,
  formatMoneyDetailed,
} from '@/components/corbel/CorbelPrimitives';

function KpiSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="cb-pane grid h-full min-h-[152px] gap-3 px-5 pb-4 pt-[18px] animate-pulse max-sm:min-h-[118px] max-sm:p-3.5"
        >
          <div className="h-4 w-24 rounded-full bg-[var(--cb-well)]" />
          <div className="flex items-end justify-between gap-3">
            <div className="grid gap-2">
              <div className="h-7 w-28 rounded-lg bg-[var(--cb-well)]" />
              <div className="h-4 w-20 rounded-full bg-[var(--cb-well)]" />
            </div>
            <div className="h-11 w-[84px] rounded-xl bg-[var(--cb-well)] max-sm:hidden" />
          </div>
          <div className="mt-1 h-4 w-28 rounded-full bg-[var(--cb-well)]" />
        </div>
      ))}
    </div>
  );
}

export default function DashboardStats({
  stats = {},
  revenueSummary = {},
  monthlyTrend = [],
  syncStatus = {},
  isLoading = false,
}) {
  const safeStats = stats && typeof stats === 'object' ? stats : {};
  const safeRevenue = revenueSummary && typeof revenueSummary === 'object' ? revenueSummary : {};
  const safeTrend = Array.isArray(monthlyTrend) ? monthlyTrend : [];
  const safeSync = syncStatus && typeof syncStatus === 'object' ? syncStatus : {};

  const totalArtists = Number(safeStats.totalArtists) || 0;
  const totalReleases = Number(safeStats.totalReleases) || 0;
  const totalStreams = Number(safeStats.totalStreams) || 0;
  const totalRevenue = Number(safeRevenue.totalNetEarnings) || 0;

  const recentEarnings = safeTrend.slice(-3).map((m) => Number(m?.netEarnings) || 0);
  const recentStreams = safeTrend.slice(-8).map((m) => Number(m?.quantity) || 0);
  const fallbackCount = Number(safeSync.fallbackReleasesCount) || 0;
  const syncedShare =
    totalReleases > 0
      ? Math.max(0, Math.min(1, (totalReleases - fallbackCount) / totalReleases))
      : 1;

  const popularArtists = Array.isArray(safeStats.popularArtists) ? safeStats.popularArtists : [];
  const eqValues = popularArtists
    .slice(0, 10)
    .map((a, _, arr) =>
      Math.max(0.2, (Number(a?.streams) || 1) / Math.max(1, Number(arr[0]?.streams) || 1))
    );

  const growthRate = Number(safeStats.growthRate) || 0;

  return (
    <CorbelHandoff loading={isLoading} skeleton={<KpiSkeletonGrid />}>
      <CorbelStaggerGroup className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <CorbelStaggerItem>
          <CorbelKpiTile
            tone="sky"
            label="Net Revenue"
            tip="Lifetime net earnings parsed across all LANDR reports"
            value={totalRevenue}
            format={formatMoneyDetailed}
            subLabel="lifetime payouts"
            moreLabel="Upload revenue"
            moreHref="/admin/revenue"
            countOnMount
          >
            <MiniBars values={recentEarnings.length ? recentEarnings : [10, 15, 22]} />
          </CorbelKpiTile>
        </CorbelStaggerItem>

        <CorbelStaggerItem>
          <CorbelKpiTile
            tone="mint"
            label="Total Streams"
            tip="Cumulative stream telemetry across catalog releases"
            value={totalStreams}
            format={formatCompactNumber}
            delta={growthRate / 100}
            subLabel="growth velocity"
            moreLabel="Trends upload"
            moreHref="/admin/analytics"
            countOnMount
          >
            <SparkLine values={recentStreams} />
          </CorbelKpiTile>
        </CorbelStaggerItem>

        <CorbelStaggerItem>
          <CorbelKpiTile
            tone="lemon"
            label="Releases"
            tip="Percent of catalog enriched cleanly beyond fallback metadata"
            value={totalReleases}
            format={formatInt}
            subLabel={`${syncStatus.pendingCount || 0} in queue`}
            moreLabel="Manage catalog"
            moreHref="/admin/releases"
            countOnMount
          >
            <MiniRing share={syncedShare} />
          </CorbelKpiTile>
        </CorbelStaggerItem>

        <CorbelStaggerItem>
          <CorbelKpiTile
            tone="coral"
            label="Signed Artists"
            tip="Active artists on Soul Distribution roster"
            value={totalArtists}
            format={formatInt}
            subLabel="global roster"
            moreLabel="Manage artists"
            moreHref="/admin/artists"
            countOnMount
          >
            <Equalizer values={eqValues} />
          </CorbelKpiTile>
        </CorbelStaggerItem>
      </CorbelStaggerGroup>
    </CorbelHandoff>
  );
}
