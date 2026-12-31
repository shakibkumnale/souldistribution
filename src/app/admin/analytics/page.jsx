'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import PendingMetadataPanel from '@/components/admin/PendingMetadataPanel';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Loader2,
  Upload,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  RefreshCw,
  FileText,
  Trash2,
  TrendingUp,
  Database,
  Clock,
} from 'lucide-react';
import Link from 'next/link';

export default function AnalyticsPage() {
  const { toast } = useToast();

  // Upload state
  const [file, setFile] = useState(null);
  const [reportDate, setReportDate] = useState('');
  const [syncSpotify, setSyncSpotify] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadResult, setUploadResult] = useState(null);
  const [syncRefreshKey, setSyncRefreshKey] = useState(0);

  // Stream record count state
  const [recordCount, setRecordCount] = useState(null);
  const [isLoadingCount, setIsLoadingCount] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCount = useCallback(async () => {
    setIsLoadingCount(true);
    try {
      const res = await fetch('/api/analytics/streamdata');
      if (res.ok) {
        const data = await res.json();
        setRecordCount(data.count ?? 0);
      }
    } catch {
      // silent
    } finally {
      setIsLoadingCount(false);
    }
  }, []);

  useEffect(() => { fetchCount(); }, [fetchCount]);

  const handleFile = (f) => {
    if (f && f.name.toLowerCase().endsWith('.csv')) {
      setFile(f);
      setUploadError('');
    } else {
      setFile(null);
      setUploadError('Please select a valid .csv file');
    }
  };

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) { setUploadError('Please select a file'); return; }

    setIsUploading(true);
    setUploadError('');
    setUploadResult(null);

    try {
      const fd = new FormData();
      fd.append('file', file);
      if (reportDate) fd.append('reportDate', reportDate);
      fd.append('syncSpotify', String(syncSpotify));

      const res = await fetch('/api/analytics/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Upload failed');

      setUploadResult(data);
      setSyncRefreshKey(k => k + 1);
      toast({
        title: 'Stream report synced',
        description: `${data.inserted} inserted · ${data.updated} updated · ${data.releasesCreated || 0} releases created · date: ${data.reportDate}${data.spotifyPermissionError ? ' (Spotify 403: fallback used)' : ''}`,
      });
      setFile(null);
      const inp = document.getElementById('stream-file-input');
      if (inp) inp.value = '';
      fetchCount();
    } catch (err) {
      setUploadError(err.message);
      toast({ title: 'Upload failed', description: err.message, variant: 'destructive' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!confirm(`Are you sure you want to delete ALL ${recordCount ?? ''} stream records? This cannot be undone.`)) return;

    setIsDeleting(true);
    try {
      const res = await fetch('/api/analytics/streamdata', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');

      toast({ title: 'Deleted', description: data.message });
      setRecordCount(0);
      setUploadResult(null);
    } catch (err) {
      toast({ title: 'Delete failed', description: err.message, variant: 'destructive' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics &amp; Streaming</h1>
          <p className="text-sm text-gray-400 mt-1">
            Upload <span className="font-medium text-purple-400">LANDR Trends Breakdown</span> CSV reports to sync stream counts, update snapshots, and auto-link releases.
          </p>
        </div>
        <Link href="/analytics">
          <Button variant="outline" size="sm">
            <BarChart3 className="h-4 w-4 mr-2" />
            View Dashboard
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upload Card */}
        <Card className="cb-pane border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[var(--cb-primary-ink)]" />
              Upload Trends Report (All-Time Streams)
            </CardTitle>
            <CardDescription className="cb-muted">
              Upload <strong>LANDR_TrendsBreakdown_*.csv</strong>. Existing records for the same date are updated; matching releases without a LANDR Track ID are automatically linked.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              {uploadError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{uploadError}</AlertDescription>
                </Alert>
              )}

              <div
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${isDragging
                  ? 'border-[var(--cb-primary)] bg-[var(--cb-primary-soft)]'
                  : 'border-[var(--cb-line-2)] hover:border-[var(--cb-primary)]'
                  }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => document.getElementById('stream-file-input').click()}
              >
                <input
                  id="stream-file-input"
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files[0])}
                />
                {file ? (
                  <div className="flex flex-col items-center gap-1">
                    <FileText className="h-8 w-8 text-[var(--cb-primary-ink)]" />
                    <p className="font-medium text-sm">{file.name}</p>
                    <p className="text-xs cb-faint">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <Upload className="h-8 w-8 cb-faint" />
                    <p className="text-sm cb-muted">
                      Drop .csv file or <span className="font-semibold text-[var(--cb-primary-ink)]">browse</span>
                    </p>
                    <p className="text-xs cb-faint mt-1">
                      e.g. LANDR_TrendsBreakdown_YYYYMMDD.csv
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="reportDate" className="text-xs cb-muted">Report Date (optional override)</Label>
                  <Input
                    id="reportDate"
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-2xl cb-well border border-[var(--cb-line)]">
                  <Label htmlFor="trendsSyncSpotify" className="text-xs">Auto-create via Spotify</Label>
                  <Switch id="trendsSyncSpotify" checked={syncSpotify} onCheckedChange={setSyncSpotify} />
                </div>
              </div>

              <button
                type="submit"
                className="cb-btn cb-btn-ink w-full disabled:opacity-50"
                disabled={isUploading || !file}
              >
                {isUploading
                  ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</>
                  : <><Upload className="mr-2 h-4 w-4" />Upload &amp; Sync Stream Report</>}
              </button>

              {uploadResult && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div className="cb-tile cb-mint flex flex-col items-center p-2.5">
                    <CheckCircle2 className="h-4 w-4 mb-1" />
                    <span className="text-lg font-bold">{uploadResult.inserted ?? 0}</span>
                    <span className="text-xs cb-muted">Inserted</span>
                  </div>
                  <div className="cb-tile cb-sky flex flex-col items-center p-2.5">
                    <RefreshCw className="h-4 w-4 mb-1" />
                    <span className="text-lg font-bold">{uploadResult.updated ?? 0}</span>
                    <span className="text-xs cb-muted">Updated</span>
                  </div>
                  <div className="cb-tile cb-lemon flex flex-col items-center p-2.5">
                    <TrendingUp className="h-4 w-4 mb-1" />
                    <span className="text-lg font-bold">
                      {(uploadResult.releasesCreated || 0) + (uploadResult.releasesBackfilledLandrId || 0)}
                    </span>
                    <span className="text-xs cb-muted">Linked/Created</span>
                  </div>
                  <div className="cb-tile cb-coral flex flex-col items-center p-2.5">
                    <Clock className="h-4 w-4 mb-1" />
                    <span className="text-lg font-bold">{uploadResult.pendingQueued ?? 0}</span>
                    <span className="text-xs cb-muted">Pending</span>
                  </div>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Database Management Card */}
        <Card className="cb-pane border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[var(--cb-primary-ink)]" />
              Stream Data Records
            </CardTitle>
            <CardDescription className="cb-muted">
              View and manage all stream data records stored in the database.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 rounded-2xl cb-well border border-[var(--cb-line)]">
              <div>
                <p className="text-sm cb-muted">Total records</p>
                {isLoadingCount ? (
                  <Loader2 className="h-5 w-5 animate-spin cb-faint mt-1" />
                ) : (
                  <p className="text-3xl font-bold">
                    {recordCount?.toLocaleString() ?? '—'}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchCount}
                disabled={isLoadingCount}
                className="cb-muted hover:text-[var(--cb-text)]"
              >
                <RefreshCw className={`h-4 w-4 ${isLoadingCount ? 'animate-spin' : ''}`} />
              </Button>
            </div>

            <div className="space-y-2">
              <p className="text-sm cb-muted">
                Tip: Upload your <strong className="text-[var(--cb-primary-ink)]">Royalties Detailed Report</strong> first when adding many new tracks — it includes ISRCs &amp; UPCs so Spotify resolves 100% accurately, then the Trends report auto-links every track.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm cb-muted">
                Permanently remove <strong className="text-[var(--cb-text)]">all</strong> stream records from the database.
                This action is <span className="text-[var(--cb-down)] font-semibold">irreversible</span>.
              </p>
              <Button
                variant="destructive"
                className="w-full"
                onClick={handleDeleteAll}
                disabled={isDeleting || recordCount === 0}
              >
                {isDeleting
                  ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Deleting...</>
                  : <><Trash2 className="mr-2 h-4 w-4" />Delete All Stream Records</>}
              </Button>
            </div>

            <div className="text-xs cb-faint border-t border-[var(--cb-line)] pt-3">
              <p>CSV format expected:</p>
              <p className="mt-1 font-mono text-[11px]">
                Name, Id, # Streams, Streams %, # Streams change, Streams change %, # Downloads, ...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <PendingMetadataPanel refreshTrigger={syncRefreshKey} onSynced={() => fetchCount()} />
    </div>
  );
}
