'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, RefreshCw, Sparkles, CheckCircle2, AlertCircle, Link2, X } from 'lucide-react';

export default function PendingMetadataPanel({ refreshTrigger = 0, onSynced = null }) {
  const [data, setData] = useState({ pendingCount: 0, fallbackReleasesCount: 0, fallbackArtistsCount: 0, items: [] });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [manualInputs, setManualInputs] = useState({});
  const [resolvingId, setResolvingId] = useState(null);
  const stopAutoRef = useRef(false);

  const loadPending = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/sync-metadata');
      if (res.ok) {
        const d = await res.json();
        setData(d);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending, refreshTrigger]);

  const runSingleBatch = async (skipIds = []) => {
    const res = await fetch('/api/admin/sync-metadata', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync', limit: 15, skipIds }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Sync failed');
    return result;
  };

  const handleSyncOnce = async () => {
    setSyncing(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const r = await runSingleBatch();
      const spWarn = r.spotifyPermissionError
        ? ` Note: Spotify returned 403 (${r.spotifyPermissionError.slice(0, 120)}) — used Deezer/iTunes fallback where available.`
        : '';
      setStatusMsg(
        `Processed ${r.processed} items: ${r.resolved} resolved, ${r.notFound} still pending, ${r.artistsEnriched || 0} artists enriched.${r.rateLimited ? ` Spotify rate limit hit (wait ${r.retryAfterSeconds}s).` : ''}${spWarn}`
      );
      await loadPending();
      if (onSynced) onSynced(r);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleAutoSyncAll = async () => {
    stopAutoRef.current = false;
    setAutoRunning(true);
    setErrorMsg('');
    let totalResolved = 0;
    let totalProcessed = 0;
    const seenIds = new Set();
    let lastPermissionErr = null;

    try {
      while (!stopAutoRef.current) {
        setStatusMsg(`Syncing batch (${totalProcessed} checked, ${totalResolved} resolved so far)...`);
        const r = await runSingleBatch([...seenIds]);
        totalResolved += r.resolved || 0;
        totalProcessed += r.processed || 0;
        if (r.spotifyPermissionError) lastPermissionErr = r.spotifyPermissionError;
        for (const id of r.processedIds || []) seenIds.add(id);
        await loadPending();

        if (r.rateLimited) {
          const waitSec = Math.min(60, Math.max(5, r.retryAfterSeconds || 15));
          setStatusMsg(`Spotify 429 rate limit reached. Cooling down ${waitSec}s before next batch...`);
          await new Promise(resolve => setTimeout(resolve, waitSec * 1000));
          continue;
        }

        if ((r.remainingPending || 0) === 0 || (r.processed || 0) === 0) {
          const spWarn = lastPermissionErr
            ? ` Spotify returned 403 (Active Premium required on app owner account); resolved matches via Deezer/iTunes fallback.`
            : '';
          setStatusMsg(`Sync complete! Checked ${totalProcessed} items, resolved ${totalResolved} (${r.remainingPending || 0} remaining).${spWarn}`);
          break;
        }
      }
      if (onSynced) onSynced();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setAutoRunning(false);
    }
  };

  const handleManualResolve = async (pendingId) => {
    const spotifyTrackInput = (manualInputs[pendingId] || '').trim();
    if (!spotifyTrackInput) return;

    setResolvingId(pendingId);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/sync-metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resolve', pendingId, spotifyTrackInput }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to resolve track');
      setStatusMsg(`Linked "${d.release?.title || 'track'}" with Spotify metadata.`);
      setManualInputs(prev => ({ ...prev, [pendingId]: '' }));
      await loadPending();
      if (onSynced) onSynced(d);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setResolvingId(null);
    }
  };

  const handleDismiss = async (pendingId) => {
    try {
      await fetch('/api/admin/sync-metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'dismiss', pendingId }),
      });
      await loadPending();
    } catch {
      // ignore
    }
  };

  return (
    <Card className="dark:bg-gray-900 border-gray-800">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-purple-400" />
              Spotify Metadata Sync Queue
            </CardTitle>
            <CardDescription>
              Tracks and artists missing Spotify metadata (or paused to avoid HTTP 429 rate limits) can be enriched in safe batches or linked manually.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={loadPending}
              disabled={loading || syncing || autoRunning}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleSyncOnce}
              disabled={syncing || autoRunning || data.pendingCount === 0}
            >
              {syncing ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
              Sync Batch (15)
            </Button>
            {autoRunning ? (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => { stopAutoRef.current = true; }}
              >
                Stop Auto-Sync
              </Button>
            ) : (
              <Button
                size="sm"
                className="bg-purple-600 hover:bg-purple-700"
                onClick={handleAutoSyncAll}
                disabled={syncing || data.pendingCount === 0}
              >
                Auto-Sync All (429-Safe)
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-gray-800/50 border border-gray-700">
            <p className="text-xs text-gray-400">Pending Items</p>
            <p className="text-2xl font-bold text-purple-400">{data.pendingCount}</p>
          </div>
          <div className="p-3 rounded-lg bg-gray-800/50 border border-gray-700">
            <p className="text-xs text-gray-400">Fallback Releases</p>
            <p className="text-2xl font-bold text-blue-400">{data.fallbackReleasesCount}</p>
          </div>
          <div className="p-3 rounded-lg bg-gray-800/50 border border-gray-700">
            <p className="text-xs text-gray-400">Fallback Artists</p>
            <p className="text-2xl font-bold text-pink-400">{data.fallbackArtistsCount}</p>
          </div>
        </div>

        {statusMsg && (
          <Alert className="bg-purple-900/30 border-purple-700 text-purple-200">
            <CheckCircle2 className="h-4 w-4 text-purple-400" />
            <AlertDescription>{statusMsg}</AlertDescription>
          </Alert>
        )}

        {errorMsg && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{errorMsg}</AlertDescription>
          </Alert>
        )}

        {data.items?.length > 0 ? (
          <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
            {data.items.map(item => (
              <div
                key={item._id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-2 p-3 rounded-lg bg-gray-800/40 border border-gray-800 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-gray-100 truncate">
                      {item.title || item.isrc || item.landrTrackId || 'Untitled'}
                    </span>
                    <Badge variant="outline" className="text-[11px] border-gray-700 text-gray-300">
                      {item.reason}
                    </Badge>
                    {item.retryCount > 0 && (
                      <span className="text-xs text-gray-500">retries: {item.retryCount}</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5 flex flex-wrap gap-3">
                    {item.primaryArtist && <span>Artist: {item.primaryArtist}</span>}
                    {item.isrc && <span className="font-mono">ISRC: {item.isrc}</span>}
                    {item.upc && <span className="font-mono">UPC: {item.upc}</span>}
                    {item.landrTrackId && <span className="font-mono">LANDR ID: {item.landrTrackId}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Input
                    value={manualInputs[item._id] || ''}
                    onChange={(e) => setManualInputs(prev => ({ ...prev, [item._id]: e.target.value }))}
                    placeholder="Spotify Track URL or ID"
                    className="h-8 w-52 text-xs bg-gray-900 border-gray-700"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-8 px-2"
                    onClick={() => handleManualResolve(item._id)}
                    disabled={resolvingId === item._id || !(manualInputs[item._id] || '').trim()}
                  >
                    {resolvingId === item._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2 text-gray-500 hover:text-red-400"
                    onClick={() => handleDismiss(item._id)}
                    title="Dismiss from pending queue"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : !loading && (
          <p className="text-sm text-gray-500 text-center py-3">
            All uploaded tracks and artists are synced. No pending items in queue.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
