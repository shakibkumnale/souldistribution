'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  CorbelAnimatedRow,
  CorbelPillTabs,
  CorbelSwitch,
} from '@/components/corbel/CorbelPrimitives';
import { CROSSFADE, REDUCED_FADE } from '@/lib/motion';
import PendingMetadataPanel from '@/components/admin/PendingMetadataPanel';
import {
  Loader2,
  AlertCircle,
  UploadCloud,
  CheckCircle2,
  FileType,
  Download,
  Trash2,
  Search,
  RefreshCw,
  BarChart3,
} from 'lucide-react';
import Link from 'next/link';

function formatCurrency(num) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(num || 0);
}

export default function AdminRevenueReportsPage() {
  const reduced = useReducedMotion();
  const [file, setFile] = useState(null);
  const [filename, setFilename] = useState('');
  const [replaceOverlappingDates, setReplaceOverlappingDates] = useState(false);
  const [syncSpotify, setSyncSpotify] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploadSummary, setUploadSummary] = useState(null);
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upload');
  const [searchTerm, setSearchTerm] = useState('');
  const [syncRefreshKey, setSyncRefreshKey] = useState(0);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/admin/revenue/reports');
      if (!response.ok) throw new Error('Failed to load reports');
      const data = await response.json();
      setReports(data.reports || []);
    } catch (err) {
      console.error('Error loading reports:', err);
      setError(err.message || 'Failed to load reports');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) {
      setFile(null);
      setFilename('');
      return;
    }
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a CSV file');
      setFile(null);
      setFilename('');
      return;
    }
    setFile(selectedFile);
    setFilename(selectedFile.name);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    setIsUploading(true);
    setError('');
    setSuccess('');
    setUploadSummary(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('replaceOverlappingDates', String(replaceOverlappingDates));
      formData.append('syncSpotify', String(syncSpotify));

      const response = await fetch('/api/analytics/revenue/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to upload file');
      }

      setFile(null);
      setFilename('');
      const inp = document.getElementById('file');
      if (inp) inp.value = '';

      setUploadSummary(data);
      const spNotice = data.spotifyPermissionError
        ? ' (Spotify returned 403 Premium required — used Deezer/iTunes fallback where available)'
        : '';
      setSuccess((data.message || `Processed ${data.total} rows (${data.inserted} inserted, ${data.updated} updated).`) + spNotice);
      setSyncRefreshKey(k => k + 1);
      fetchReports();
    } catch (err) {
      console.error('Error uploading file:', err);
      setError(err.message || 'An error occurred during upload');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteReport = async (reportId) => {
    if (!confirm(`Are you sure you want to delete "${reportId}" and all its revenue entries?`)) {
      return;
    }
    try {
      setIsLoading(true);
      const response = await fetch(`/api/admin/revenue/reports/${encodeURIComponent(reportId)}`, {
        method: 'DELETE',
      });
      const d = await response.json();
      if (!response.ok) throw new Error(d.error || 'Failed to delete report');
      fetchReports();
      setSuccess(d.message || 'Report deleted successfully');
    } catch (err) {
      console.error('Error deleting report:', err);
      setError(err.message || 'Failed to delete report');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredReports = reports.filter(report =>
    (report.filename || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1">Revenue Reports</h1>
          <p className="text-sm text-gray-400">
            Upload yearly or monthly <span className="text-purple-400 font-medium">LANDR Royalties Detailed Reports</span> — automatically updates existing rows, prevents duplicates, and creates missing artists &amp; releases via Spotify ISRC/UPC lookup.
          </p>
        </div>
        <Link href="/analytics/revenue">
          <Button variant="outline" size="sm">
            <BarChart3 className="h-4 w-4 mr-2" />
            Revenue Dashboard
          </Button>
        </Link>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="bg-[var(--cb-up-soft)] border-[var(--cb-up)] text-[var(--cb-up)]">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        <CorbelPillTabs
          variant="ink"
          layoutId="admin-revenue-tabs"
          label="Revenue report sections"
          value={activeTab}
          onSelect={setActiveTab}
          items={[
            { id: 'upload', label: 'Upload Report' },
            { id: 'manage', label: 'Manage Reports', count: reports.length },
          ]}
        />

        <AnimatePresence mode="wait" initial={false}>
          {activeTab === 'upload' ? (
            <motion.div
              key="upload"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={reduced ? REDUCED_FADE : CROSSFADE}
              className="space-y-6"
            >
          <Card className="cb-pane border-0">
            <CardHeader>
              <CardTitle>Upload Revenue Report (Monthly or Yearly Combined)</CardTitle>
              <CardDescription className="cb-muted">
                Re-uploading a yearly report (e.g. Jan–Dec) or overlapping monthly report automatically updates previous rows and adds only new entries without duplication.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="file">Revenue Report File (CSV)</Label>
                  <div className="flex items-center justify-center w-full">
                    <label
                      htmlFor="file"
                      className="flex flex-col items-center justify-center w-full h-52 border-2 border-dashed border-[var(--cb-line-2)] rounded-2xl cursor-pointer cb-well hover:border-[var(--cb-primary)] transition-colors"
                    >
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        {filename ? (
                          <>
                            <FileType className="w-10 h-10 mb-3 text-[var(--cb-primary-ink)]" />
                            <p className="mb-1 text-sm font-semibold">{filename}</p>
                            <p className="text-xs cb-faint">Click to change file</p>
                          </>
                        ) : (
                          <>
                            <UploadCloud className="w-10 h-10 mb-3 cb-faint" />
                            <p className="mb-1 text-sm cb-muted">
                              <span className="font-semibold text-[var(--cb-primary-ink)]">Click to upload</span> LANDR_RoyaltiesDetailedReport_*.csv
                            </p>
                            <p className="text-xs cb-faint">Yearly or monthly CSV exports</p>
                          </>
                        )}
                      </div>
                      <Input
                        id="file"
                        type="file"
                        accept=".csv"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl cb-well border border-[var(--cb-line)]">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Label htmlFor="syncSpotify" className="text-sm font-medium">Auto-fetch Spotify Metadata (ISRC / UPC)</Label>
                      <p className="text-xs cb-faint">Creates missing artists &amp; releases automatically with 429 pacing.</p>
                    </div>
                    <CorbelSwitch
                      id="syncSpotify"
                      label="Auto-fetch Spotify Metadata"
                      checked={syncSpotify}
                      onChange={setSyncSpotify}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Label htmlFor="replaceOverlappingDates" className="text-sm font-medium">Replace Overlapping Payment Dates</Label>
                      <p className="text-xs cb-faint">Overwrite existing rows on matching payment dates (for corrected full exports).</p>
                    </div>
                    <CorbelSwitch
                      id="replaceOverlappingDates"
                      label="Replace Overlapping Payment Dates"
                      checked={replaceOverlappingDates}
                      onChange={setReplaceOverlappingDates}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="cb-btn cb-btn-ink w-full disabled:opacity-50"
                  disabled={isUploading || !file}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing Report &amp; Resolving Releases...
                    </>
                  ) : (
                    'Upload & Sync Revenue Report'
                  )}
                </button>

                {uploadSummary && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div className="cb-tile cb-mint p-3 text-center">
                      <p className="text-xl font-bold">{uploadSummary.inserted ?? 0}</p>
                      <p className="text-xs cb-muted">Rows Inserted</p>
                    </div>
                    <div className="cb-tile cb-sky p-3 text-center">
                      <p className="text-xl font-bold">{uploadSummary.updated ?? 0}</p>
                      <p className="text-xs cb-muted">Rows Updated</p>
                    </div>
                    <div className="cb-tile cb-lemon p-3 text-center">
                      <p className="text-xl font-bold">
                        {(uploadSummary.releases?.createdFromSpotify || 0) + (uploadSummary.releases?.createdFallback || 0)}
                      </p>
                      <p className="text-xs cb-muted">
                        Releases Created ({uploadSummary.releases?.createdFromSpotify || 0} Spotify)
                      </p>
                    </div>
                    <div className="cb-tile cb-coral p-3 text-center">
                      <p className="text-xl font-bold">
                        {(uploadSummary.artists?.createdFromSpotify || 0) + (uploadSummary.artists?.createdFallback || 0)}
                      </p>
                      <p className="text-xs cb-muted">
                        Artists Created ({uploadSummary.linkedLegacyRows || 0} linked)
                      </p>
                    </div>
                  </div>
                )}

                <div className="text-xs cb-faint">
                  <p>Expected columns: Payment Date, Start of reporting period, End of reporting period, Store, Store service, Country of sale or stream, Album, UPC, Track, ISRC, Primary artist(s), Featured artist(s), Quantity of sales or streams, Gross earnings (USD), Net earnings (USD), Share %</p>
                </div>
              </form>
            </CardContent>
          </Card>

          <PendingMetadataPanel refreshTrigger={syncRefreshKey} onSynced={() => fetchReports()} />
            </motion.div>
          ) : (
            <motion.div
              key="manage"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={reduced ? REDUCED_FADE : CROSSFADE}
            >
          <Card className="cb-pane border-0">
            <CardHeader>
              <CardTitle>Manage Revenue Reports</CardTitle>
              <CardDescription className="cb-muted">View, export, or delete uploaded revenue reports</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 cb-faint" />
                <Input
                  placeholder="Search reports..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 text-[var(--cb-primary)] animate-spin" />
                  <span className="ml-2">Loading reports...</span>
                </div>
              ) : filteredReports.length === 0 ? (
                <div className="text-center py-8 cb-faint">
                  {searchTerm ? 'No reports match your search' : 'No reports have been uploaded yet'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--cb-line)] cb-faint">
                        <th className="px-4 py-2">Filename</th>
                        <th className="px-4 py-2">Upload Date</th>
                        <th className="px-4 py-2 text-right">Entries</th>
                        <th className="px-4 py-2 text-right">Net Earnings</th>
                        <th className="px-4 py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence initial={false}>
                        {filteredReports.map((report) => (
                          <CorbelAnimatedRow key={report._id || report.filename} className="cb-row border-b border-[var(--cb-line)]">
                            <td className="px-4 py-3">
                              <div className="flex items-center">
                                <FileType className="h-4 w-4 mr-2 text-[var(--cb-primary-ink)] flex-shrink-0" />
                                <span className="truncate max-w-xs">{report.filename}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 cb-faint">
                              {report.uploadDate ? new Date(report.uploadDate).toLocaleString() : '—'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {(report.entriesCount || 0).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right text-[var(--cb-primary-ink)] font-semibold">
                              {formatCurrency(report.totalNetEarnings)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex justify-end space-x-2">
                                <Button variant="outline" size="sm" asChild>
                                  <a href={`/api/admin/revenue/reports/${encodeURIComponent(report._id)}`}>
                                    <Download className="h-4 w-4 mr-1" />
                                    Export
                                  </a>
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDeleteReport(report._id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </CorbelAnimatedRow>
                        ))}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <Button variant="outline" size="sm" onClick={fetchReports} disabled={isLoading}>
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />}
                  Refresh
                </Button>
              </div>
            </CardContent>
          </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
