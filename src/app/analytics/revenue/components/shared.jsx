'use client';

import { ArrowLeft, Music } from 'lucide-react';
import {
  formatCompactNumber,
  formatMoney,
  formatMoneyDetailed,
} from '@/components/corbel/CorbelPrimitives';

export const CHART_COLORS = [
  'var(--cb-c1)',
  'var(--cb-c2)',
  'var(--cb-c3)',
  'var(--cb-c4)',
  'var(--cb-c5)',
];

const PLATFORM_COLORS = {
  Spotify: '#1DB954',
  'Apple Music': '#FA243C',
  iTunes: '#FB5BC5',
  YouTube: '#FF0000',
  'YouTube Music': '#FF4E45',
  'Amazon Music': '#00A8E1',
  Deezer: '#A238FF',
  TikTok: '#38BDF8',
  Tidal: '#14B8A6',
  JioSaavn: '#2BC5B4',
  Gaana: '#E72C30',
  Wynk: '#EE3342',
  Instagram: '#E1306C',
  Facebook: '#1877F2',
  Pandora: '#3668FF',
  SoundCloud: '#FF5500',
};

export function getPlatformColor(name) {
  if (!name) return 'var(--cb-c1)';
  for (const [key, color] of Object.entries(PLATFORM_COLORS)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return color;
  }
  let h = 0;
  for (let i = 0; i < name.length; i += 1) h = name.charCodeAt(i) + ((h << 5) - h);
  return CHART_COLORS[Math.abs(h) % CHART_COLORS.length];
}

export function formatCurrency(v) {
  if (v === undefined || v === null || Number.isNaN(v)) return '$0.00';
  if (Math.abs(v) > 0 && Math.abs(v) < 0.01) return `$${Number(v).toFixed(4)}`;
  return formatMoneyDetailed(v);
}

export function formatNumber(n) {
  return formatCompactNumber(n || 0);
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-[20px] cb-well ${className}`} />;
}

export function StatCard({ icon: Icon, label, value, sub, tone = 'sky' }) {
  return (
    <div className={`cb-tile cb-${tone} rounded-[22px] p-5`}>
      <div className="mb-3 flex items-center gap-3">
        {Icon ? (
          <div className="cb-well grid h-10 w-10 place-items-center rounded-xl text-[var(--cb-primary-ink)]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        ) : null}
        <span className="cb-muted text-[12.5px] font-semibold">{label}</span>
      </div>
      <p className="text-[26px] font-semibold tracking-[-0.025em]">{value}</p>
      {sub ? <p className="cb-faint mt-1 text-xs">{sub}</p> : null}
    </div>
  );
}

export function PlatformBadge({ store, earnings }) {
  const color = getPlatformColor(store);
  return (
    <span className="cb-well inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--cb-text)]">
      <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="max-w-[110px] truncate">{store || 'Unknown'}</span>
      {earnings !== undefined && (
        <span className="cb-faint font-semibold">{formatMoney(earnings)}</span>
      )}
    </span>
  );
}

export function PlatformBar({ platformBreakdown = [], total }) {
  if (!platformBreakdown.length || !total) return null;
  return (
    <div className="cb-well mt-2 flex h-1.5 w-full overflow-hidden rounded-full">
      {platformBreakdown.slice(0, 6).map((p, i) => (
        <div
          key={p.store || i}
          title={`${p.store}: ${formatCurrency(p.netEarnings)}`}
          style={{
            width: `${Math.max(2, (p.netEarnings / total) * 100)}%`,
            backgroundColor: getPlatformColor(p.store),
          }}
        />
      ))}
    </div>
  );
}

export function BackButton({ onClick, label = 'Back' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cb-btn cb-btn-sm mb-5"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="cb-tip rounded-xl px-3.5 py-2.5 text-xs">
      {label ? <p className="mb-1 font-semibold">{label}</p> : null}
      {payload.map((p, i) => (
        <p key={i} className="font-medium">
          {p.name}:{' '}
          {p.name?.toLowerCase().includes('stream') || p.name?.toLowerCase().includes('qty')
            ? formatNumber(p.value)
            : formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
}

export function TrackRow({ track, onClick, rank }) {
  return (
    <tr
      onClick={onClick}
      className="cb-row cursor-pointer border-b border-[var(--cb-line)] transition-colors"
    >
      <td className="cb-faint w-8 px-4 py-3 text-sm">{rank}</td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          {track.coverImage ? (
            <img
              src={track.coverImage}
              alt={track.track || track.title || ''}
              className="h-9 w-9 flex-shrink-0 rounded-lg object-cover border border-[var(--cb-line)]"
            />
          ) : (
            <div className="cb-well grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg">
              <Music className="cb-faint h-4 w-4" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold text-[var(--cb-text)] transition-colors">
              {track.track || track.isrc || 'Unknown Track'}
            </p>
            {track.isrc ? (
              <p className="cb-faint font-mono text-xs">{track.isrc}</p>
            ) : null}
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-right font-semibold text-[var(--cb-primary-ink)]">
        {formatCurrency(track.netEarnings)}
      </td>
      <td className="cb-muted hidden px-4 py-3 text-right text-sm sm:table-cell">
        {formatNumber(track.quantity)}
      </td>
    </tr>
  );
}
