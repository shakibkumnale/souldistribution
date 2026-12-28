// src/app/admin/artists/page.jsx
'use client';

import { Suspense, useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/components/ui/use-toast';
import { generateSlug } from '@/lib/utils';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRefresh } from '@/lib/refresh-context';
import {
  Plus,
  RefreshCw,
  Edit2,
  Trash2,
  Eye,
  Loader2,
  X,
  Users,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

function formatFetchTimestamp(val) {
  if (!val) return 'Never fetched';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return 'Never fetched';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function isBrokenOrPlaceholderImage(url) {
  if (!url) return true;
  return (
    url.includes('placeholder') ||
    url.includes('placehold.co') ||
    url.includes('dzcdn.net/images/artist//') ||
    url.includes('d41d8cd98f00b204e9800998ecf8427e')
  );
}

function ArtistsQuerySync({ onEditId, onOpenAdd }) {
  const searchParams = useSearchParams();
  const editParam = searchParams.get('edit');
  const addParam = searchParams.get('add');

  useEffect(() => {
    if (editParam) {
      onEditId(editParam);
    } else if (addParam === 'true') {
      onOpenAdd();
    }
  }, [editParam, addParam, onEditId, onOpenAdd]);

  return null;
}

export default function AdminArtists() {
  const [artists, setArtists] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingArtist, setEditingArtist] = useState(null);
  const [syncingArtistId, setSyncingArtistId] = useState(null);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [bulkStatus, setBulkStatus] = useState('');
  const stopBulkRef = useRef(false);
  const handledQueryRef = useRef('');
  const router = useRouter();
  const { toast } = useToast();
  const { refreshKey } = useRefresh();

  const fetchArtists = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/artists?fetchAll=true&noCache=true&t=${Date.now()}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch artists: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      if (!data.artists || !Array.isArray(data.artists)) {
        throw new Error('Invalid response format: artists data is missing or not an array');
      }

      setArtists(data.artists);
    } catch (err) {
      console.error('Error fetching artists:', err);
      setError(err.message);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchArtists();
  }, [refreshKey, fetchArtists]);

  const openEditById = useCallback(async (artistId, fallbackArtist = null) => {
    if (!artistId) return;
    if (fallbackArtist) {
      setEditingArtist(fallbackArtist);
      setShowAddForm(true);
    }
    try {
      const response = await fetch(`/api/artists/${artistId}?fresh=true&t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!response.ok) {
        if (!fallbackArtist) throw new Error('Failed to fetch artist details');
        return;
      }
      const fullArtistData = await response.json();
      setEditingArtist(fullArtistData);
      setShowAddForm(true);
    } catch (err) {
      console.error('Error loading artist for editing:', err);
      setError(err.message);
    }
  }, []);

  const handleQueryEditId = useCallback((editId) => {
    if (handledQueryRef.current === `edit:${editId}`) return;
    handledQueryRef.current = `edit:${editId}`;
    openEditById(editId);
  }, [openEditById]);

  const handleQueryOpenAdd = useCallback(() => {
    if (handledQueryRef.current === 'add') return;
    handledQueryRef.current = 'add';
    setEditingArtist(null);
    setShowAddForm(true);
  }, []);

  const handleEdit = (artist) => {
    openEditById(artist._id, artist);
  };

  const handleDelete = async (artistId) => {
    if (!confirm('Are you sure you want to delete this artist?')) return;

    try {
      const response = await fetch(`/api/artists/${artistId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete artist');

      setArtists(prev => prev.filter(artist => artist._id !== artistId));
      toast({
        title: 'Artist Deleted',
        description: 'Artist removed successfully.',
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSyncSingleArtist = async (artist) => {
    if (!artist?._id) return;
    setSyncingArtistId(artist._id);
    try {
      const res = await fetch('/api/admin/artists/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artistId: artist._id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch artist data');

      if (data.artist) {
        setArtists(prev => prev.map(a => (a._id === artist._id ? { ...a, ...data.artist } : a)));
      } else {
        await fetchArtists({ silent: true });
      }

      const followersText =
        typeof data.artist?.spotifyData?.followers === 'number'
          ? data.artist.spotifyData.followers.toLocaleString()
          : 'N/A';
      const note = data.spotifyPermissionError
        ? ' (Spotify 403 Premium required; used fallback catalog)'
        : '';
      toast({
        title: `Updated ${artist.name}`,
        description: `Source: ${data.meta?.source || 'catalog'} · Followers: ${followersText}${note}`,
      });
    } catch (err) {
      toast({
        title: 'Sync Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setSyncingArtistId(null);
    }
  };

  const handleBulkUpdateArtists = async () => {
    stopBulkRef.current = false;
    setBulkUpdating(true);
    setError(null);
    let totalProcessed = 0;
    let totalUpdated = 0;
    let totalImagesUpdated = 0;
    let totalFollowersUpdated = 0;
    const seenIds = new Set();
    let lastPermErr = null;

    try {
      while (!stopBulkRef.current) {
        setBulkStatus(
          `Updating artists metadata (${totalProcessed} checked, ${totalImagesUpdated} images updated, ${totalFollowersUpdated} followers updated)...`
        );
        const res = await fetch('/api/admin/artists/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ limit: 15, skipIds: [...seenIds] }),
        });
        const r = await res.json();
        if (!res.ok) throw new Error(r.error || 'Bulk artist update failed');

        totalProcessed += r.processed || 0;
        totalUpdated += r.updated || 0;
        totalImagesUpdated += r.imagesUpdated || 0;
        totalFollowersUpdated += r.followersUpdated || 0;
        if (r.spotifyPermissionError) lastPermErr = r.spotifyPermissionError;
        for (const id of r.processedIds || []) seenIds.add(id);

        await fetchArtists({ silent: true });

        if (r.rateLimited) {
          const waitSec = Math.min(60, Math.max(5, r.retryAfterSeconds || 15));
          setBulkStatus(`Spotify rate limit reached. Cooling down ${waitSec}s before continuing...`);
          await new Promise(resolve => setTimeout(resolve, waitSec * 1000));
          continue;
        }

        if ((r.processed || 0) === 0 || (r.remainingCount || 0) === 0) {
          const spNote = lastPermErr
            ? ' Spotify returned 403 (Premium required on app owner account); used oEmbed / Deezer / uploaded-track fallback where available.'
            : '';
          const finalMsg = `All artists update complete! Checked ${totalProcessed} (${totalUpdated} synced, ${totalImagesUpdated} images updated, ${totalFollowersUpdated} followers refreshed).${spNote}`;
          setBulkStatus(finalMsg);
          toast({
            title: 'Artists Updated',
            description: `${totalUpdated} synced · ${totalImagesUpdated} images · ${totalFollowersUpdated} followers`,
          });
          break;
        }
      }
    } catch (err) {
      setError(err.message);
      setBulkStatus('');
    } finally {
      setBulkUpdating(false);
    }
  };

  const closeModal = () => {
    setShowAddForm(false);
    setEditingArtist(null);
    if (typeof window !== 'undefined' && window.location.search) {
      router.replace('/admin/artists', { scroll: false });
    }
  };

  const filteredArtists = artists.filter(artist =>
    artist?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (artist?.spotifyData?.genres && artist.spotifyData.genres.some(
      genre => genre.toLowerCase().includes(searchQuery.toLowerCase())
    ))
  );

  const missingPicsCount = artists.filter(a => isBrokenOrPlaceholderImage(a.image)).length;
  const withFollowersCount = artists.filter(a => typeof a.spotifyData?.followers === 'number' && a.spotifyData.followers > 0).length;

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <ArtistsQuerySync onEditId={handleQueryEditId} onOpenAdd={handleQueryOpenAdd} />
      </Suspense>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Artists</h1>
          <p className="text-sm text-gray-400">
            Manage artists, followers, and fetch latest metadata from Spotify or uploaded tracks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Input
              placeholder="Search artists..."
              className="pr-8 w-full"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="absolute right-3 top-2.5 text-gray-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
            </span>
          </div>

          {bulkUpdating ? (
            <Button
              type="button"
              variant="destructive"
              onClick={() => { stopBulkRef.current = true; }}
              className="flex items-center gap-1"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              Stop Update
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={handleBulkUpdateArtists}
              disabled={isLoading || artists.length === 0}
              className="flex items-center gap-1.5"
            >
              <Sparkles className="h-4 w-4 text-purple-400" />
              Update All Artists
            </Button>
          )}

          <Button
            type="button"
            className="flex items-center gap-1 bg-purple-600 hover:bg-purple-700"
            onClick={() => {
              setEditingArtist(null);
              setShowAddForm(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Artist
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400">Total Artists</p>
              <p className="text-2xl font-bold">{artists.length}</p>
            </div>
            <Users className="h-6 w-6 text-purple-400" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400">Artists With Followers Data</p>
              <p className="text-2xl font-bold text-green-400">{withFollowersCount}</p>
            </div>
            <CheckCircle2 className="h-6 w-6 text-green-400" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400">Missing / Placeholder Photos</p>
              <p className="text-2xl font-bold text-amber-400">{missingPicsCount}</p>
            </div>
            <AlertCircle className="h-6 w-6 text-amber-400" />
          </CardContent>
        </Card>
      </div>

      {bulkStatus && (
        <Alert className="bg-purple-900/30 border-purple-700 text-purple-100">
          <CheckCircle2 className="h-4 w-4 text-purple-400" />
          <AlertDescription>{bulkStatus}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card className="overflow-hidden">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle>All Artists ({filteredArtists.length})</CardTitle>
          <Button variant="outline" size="sm" onClick={() => fetchArtists()} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
            </div>
          ) : filteredArtists.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No artists found. Click Add Artist to create one.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredArtists.map((artist) => {
                const imgSrc =
                  !isBrokenOrPlaceholderImage(artist.image)
                    ? artist.image
                    : artist.spotifyData?.images?.[0]?.url || '/images/placeholder-artist.jpg';
                const lastFetched = artist.followersLastFetchedAt || artist.lastMetadataFetchAt;
                const followersVal =
                  typeof artist.spotifyData?.followers === 'number'
                    ? artist.spotifyData.followers.toLocaleString()
                    : '—';
                const isSyncing = syncingArtistId === artist._id;

                return (
                  <div
                    key={artist._id ? artist._id.toString() : `artist-${artist.name}`}
                    className="border border-gray-800 rounded-lg p-3 sm:p-4 bg-gray-900/40 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <img
                            src={imgSrc}
                            alt={artist.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = '/images/placeholder-artist.jpg';
                            }}
                            className="h-12 w-12 flex-shrink-0 rounded-full object-cover border border-gray-700"
                          />
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/admin/artists/${artist.slug}`}
                              className="font-semibold hover:text-purple-400 block truncate"
                            >
                              {artist.name}
                            </Link>
                            <p className="text-xs text-gray-400 truncate">
                              {artist.spotifyData?.genres?.[0] || (artist.spotifyArtistId ? `ID: ${artist.spotifyArtistId}` : 'No Spotify ID')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => router.push(`/admin/artists/${artist.slug}`)}
                            className="text-blue-400 hover:text-blue-300 h-8 w-8"
                            title="View Artist"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(artist)}
                            className="text-purple-400 hover:text-purple-300 h-8 w-8"
                            title="Edit Artist"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(artist._id)}
                            className="text-red-400 hover:text-red-300 h-8 w-8"
                            title="Delete Artist"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-gray-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="text-gray-400">Followers: </span>
                          <span className="font-semibold text-gray-100">{followersVal}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {artist.metadataSource && (
                            <Badge variant="outline" className="text-[10px] border-gray-700 text-gray-300">
                              {artist.metadataSource}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-1">
                        Last fetched: {formatFetchTimestamp(lastFetched)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-800/80">
                      <div className="flex flex-wrap gap-1">
                        {!artist.plans || artist.plans.length === 0 ? (
                          <span className="text-xs text-gray-500 italic">No active plans</span>
                        ) : (
                          artist.plans.map((plan, index) => (
                            <span
                              key={index}
                              className="px-1.5 py-0.5 text-[11px] rounded bg-gray-800 border border-gray-700 text-green-400"
                            >
                              {plan.type.toUpperCase()} ({plan.paymentStatus})
                            </span>
                          ))
                        )}
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={isSyncing || bulkUpdating}
                        onClick={() => handleSyncSingleArtist(artist)}
                        className="h-7 px-2.5 text-xs flex-shrink-0"
                        title="Fetch latest profile photo, followers, and track metadata"
                      >
                        {isSyncing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5 mr-1" />
                        )}
                        Fetch Latest Data
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">
                {editingArtist ? `Edit Artist: ${editingArtist.name}` : 'Add New Artist'}
              </h2>
              <Button type="button" variant="ghost" size="icon" onClick={closeModal}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <ArtistForm
              artist={editingArtist}
              onCancel={closeModal}
              onSuccess={(saved) => {
                closeModal();
                fetchArtists({ silent: true });
                toast({
                  title: editingArtist ? 'Artist Updated' : 'Artist Added',
                  description: `${saved?.name || 'Artist'} saved successfully.`,
                });
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ArtistForm({ artist, onSuccess, onCancel }) {
  const getPlanPrice = (planType) => {
    switch (planType) {
      case 'basic': return 99;
      case 'pro': return 599;
      case 'premium': return 1199;
      case 'aoc': return 499;
      default: return 0;
    }
  };

  const [formData, setFormData] = useState({
    name: artist?.name || '',
    slug: artist?.slug || '',
    bio: artist?.bio || '',
    image: artist?.image || '',
    spotifyUrl: artist?.spotifyUrl || '',
    spotifyArtistId: artist?.spotifyArtistId || '',
    instagramUrl: artist?.instagramUrl || '',
    featured: artist?.featured ?? false,
    plans: Array.isArray(artist?.plans) ? artist.plans : [],
    paymentHistory: Array.isArray(artist?.paymentHistory) ? artist.paymentHistory : [],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [spotifyData, setSpotifyData] = useState(artist?.spotifyData || null);
  const [metaSourceNote, setMetaSourceNote] = useState('');
  const [error, setError] = useState(null);
  const [showAddPlan, setShowAddPlan] = useState(false);
  const [newPlan, setNewPlan] = useState({
    type: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    autoRenew: false,
    paymentStatus: 'pending',
    price: getPlanPrice(''),
  });

  useEffect(() => {
    if (artist) {
      setFormData({
        name: artist.name || '',
        slug: artist.slug || '',
        bio: artist.bio || '',
        image: artist.image || '',
        spotifyUrl: artist.spotifyUrl || '',
        spotifyArtistId: artist.spotifyArtistId || '',
        instagramUrl: artist.instagramUrl || '',
        featured: artist.featured ?? false,
        plans: Array.isArray(artist.plans) ? artist.plans : [],
        paymentHistory: Array.isArray(artist.paymentHistory) ? artist.paymentHistory : [],
      });
      setSpotifyData(artist.spotifyData || null);
    } else {
      setFormData({
        name: '',
        slug: '',
        bio: '',
        image: '',
        spotifyUrl: '',
        spotifyArtistId: '',
        instagramUrl: '',
        featured: false,
        plans: [],
        paymentHistory: [],
      });
      setSpotifyData(null);
    }
    setError(null);
    setMetaSourceNote('');
  }, [artist]);

  const handleChange = (e) => {
    const { id, value } = e.target;

    if (id === 'name') {
      setFormData(prev => ({
        ...prev,
        name: value,
        slug: !artist ? generateSlug(value) : (prev.slug || generateSlug(value)),
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [id]: value,
      }));
    }
  };

  const fetchSpotifyArtistData = async () => {
    if (!formData.spotifyArtistId && !artist?._id) {
      setError('Please enter a Spotify Artist ID (or save first to resolve from tracks).');
      return;
    }

    setFetchingMeta(true);
    setError(null);
    setMetaSourceNote('');

    try {
      const qs = new URLSearchParams({
        artistId: formData.spotifyArtistId || '',
        dbArtistId: artist?._id || '',
        name: formData.name || '',
      });
      const response = await fetch(`/api/spotify?${qs.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch artist metadata');
      }

      const fetched = data.artist || {};
      const nextFollowers = fetched.followers?.total ?? fetched.followers ?? 0;
      const normalizedSpotifyData = {
        followers: typeof nextFollowers === 'number' ? nextFollowers : 0,
        genres: fetched.genres || [],
        popularity: fetched.popularity ?? 0,
        images: fetched.images || [],
        external_urls: fetched.external_urls,
      };
      setSpotifyData(normalizedSpotifyData);
      setMetaSourceNote(
        `Fetched via ${data.source || 'spotify'}${data.permissionError ? ' (Spotify 403 fallback)' : ''}`
      );

      setFormData(prev => ({
        ...prev,
        name: fetched.name || prev.name,
        slug: prev.slug || generateSlug(fetched.name || prev.name),
        spotifyArtistId: fetched.id || prev.spotifyArtistId,
        spotifyUrl: fetched.external_urls?.spotify || prev.spotifyUrl,
        image: fetched.images?.[0]?.url || prev.image,
      }));
    } catch (err) {
      console.error('Error fetching artist metadata:', err);
      setError(err.message);
    } finally {
      setFetchingMeta(false);
    }
  };

  const handleAddPlan = () => {
    const planExists = formData.plans.some(
      plan => plan.type === newPlan.type && plan.status === 'active'
    );

    if (planExists) {
      setError(`This artist already has an active ${newPlan.type} plan. Please update the existing plan instead.`);
      return;
    }

    setError(null);
    const updatedPlan = {
      ...newPlan,
      status: 'active',
      purchaseDate: new Date(),
    };
    const paymentEntry = {
      plan: newPlan.type,
      amount: newPlan.price,
      status: newPlan.paymentStatus,
      date: new Date(),
      paymentMethod: 'credit_card',
    };

    setFormData(prev => ({
      ...prev,
      plans: [...prev.plans, updatedPlan],
      paymentHistory: [paymentEntry, ...prev.paymentHistory],
    }));

    setNewPlan({
      type: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      autoRenew: false,
      paymentStatus: 'pending',
      price: getPlanPrice(''),
    });
    setShowAddPlan(false);
  };

  const handleRemovePlan = (index) => {
    setFormData(prev => ({
      ...prev,
      plans: prev.plans.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const cleanName = (formData.name || '').trim();
      const cleanSlug = (formData.slug || generateSlug(cleanName)).trim();
      if (!cleanName || !cleanSlug) {
        throw new Error('Artist Name and Slug are required');
      }

      const dataToSubmit = {
        ...formData,
        name: cleanName,
        slug: cleanSlug,
        bio: (formData.bio || '').trim() || `${cleanName} is an independent artist distributed by Soul Distribution.`,
        image: (formData.image || '').trim() || '/images/placeholder-artist.jpg',
        ...(spotifyData ? { spotifyData, lastMetadataFetchAt: new Date().toISOString() } : {}),
        plans: formData.plans.map(plan => ({
          ...plan,
          price: plan.price || getPlanPrice(plan.type),
          status: plan.status || 'active',
          startDate: plan.startDate || new Date().toISOString(),
        })),
      };

      const url = artist?._id ? `/api/artists/${artist._id}` : '/api/artists';
      const method = artist?._id ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataToSubmit),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to save artist (${response.status})`);
      }

      const savedArtist = await response.json();
      onSuccess(savedArtist);
    } catch (err) {
      console.error('Error saving artist:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlanTypeChange = (e) => {
    const type = e.target.value;
    setNewPlan(prev => ({
      ...prev,
      type,
      price: getPlanPrice(type),
    }));
  };

  const updatePlanPaymentStatus = (index, newStatus) => {
    const updatedPlans = [...formData.plans];
    const plan = updatedPlans[index];
    if (plan.paymentStatus === newStatus) return;

    updatedPlans[index] = { ...plan, paymentStatus: newStatus };

    const existingEntryIndex = formData.paymentHistory.findIndex(
      entry => entry.plan === plan.type && entry.amount === (plan.price || getPlanPrice(plan.type))
    );

    if (existingEntryIndex !== -1) {
      const updatedPaymentHistory = [...formData.paymentHistory];
      updatedPaymentHistory[existingEntryIndex] = {
        ...updatedPaymentHistory[existingEntryIndex],
        status: newStatus,
        date: new Date(),
      };
      setFormData(prev => ({
        ...prev,
        plans: updatedPlans,
        paymentHistory: updatedPaymentHistory,
      }));
    } else {
      const paymentEntry = {
        plan: plan.type,
        amount: plan.price || getPlanPrice(plan.type),
        status: newStatus,
        date: new Date(),
        paymentMethod: 'credit_card',
        transactionId: `tx_${Date.now()}`,
      };
      setFormData(prev => ({
        ...prev,
        plans: updatedPlans,
        paymentHistory: [paymentEntry, ...prev.paymentHistory],
      }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div>
        <label htmlFor="spotifyArtistId" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
          Spotify Artist ID
        </label>
        <div className="mt-1 flex space-x-2">
          <Input
            id="spotifyArtistId"
            value={formData.spotifyArtistId}
            onChange={handleChange}
            placeholder="e.g. 0TnOYISbd1XYRBk9myaseg"
            className="flex-1"
          />
          <Button
            type="button"
            onClick={fetchSpotifyArtistData}
            disabled={fetchingMeta || (!formData.spotifyArtistId && !artist?._id)}
            className="bg-green-600 hover:bg-green-700"
          >
            {fetchingMeta ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Fetch Data'
            )}
          </Button>
        </div>
        <p className="mt-1 text-xs text-gray-400">
          Enter Spotify Artist ID or click Fetch Data to enrich from Spotify / uploaded tracks.
        </p>
      </div>

      {spotifyData && (
        <div className="bg-green-950/40 border border-green-700/50 p-3 rounded-md text-xs text-green-200 space-y-1">
          <div className="font-semibold flex items-center justify-between">
            <span>Metadata Summary</span>
            {metaSourceNote && <span className="text-green-300 font-normal">{metaSourceNote}</span>}
          </div>
          <div>
            Followers: {typeof (spotifyData.followers?.total ?? spotifyData.followers) === 'number'
              ? (spotifyData.followers?.total ?? spotifyData.followers).toLocaleString()
              : 'N/A'}
            {spotifyData.genres?.length > 0 && ` · Genres: ${spotifyData.genres.join(', ')}`}
          </div>
          {artist?.lastMetadataFetchAt && (
            <div className="text-green-300/80">
              Last fetched: {formatFetchTimestamp(artist.followersLastFetchedAt || artist.lastMetadataFetchAt)}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Artist Name *
          </label>
          <Input
            id="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Artist Name"
            className="mt-1"
            required
          />
        </div>
        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            URL Slug *
          </label>
          <Input
            id="slug"
            value={formData.slug}
            onChange={handleChange}
            placeholder="artist-name"
            className="mt-1"
            required
          />
        </div>
      </div>

      <div>
        <label htmlFor="bio" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
          Biography
        </label>
        <textarea
          id="bio"
          value={formData.bio}
          onChange={handleChange}
          rows={3}
          placeholder="Artist biography"
          className="mt-1 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-2 shadow-sm sm:text-sm"
        />
      </div>

      <div>
        <label htmlFor="image" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
          Profile Image URL
        </label>
        <Input
          id="image"
          value={formData.image}
          onChange={handleChange}
          placeholder="https://example.com/image.jpg"
          className="mt-1"
        />
        {formData.image && (
          <div className="mt-2">
            <img
              src={formData.image}
              alt="Preview"
              className="h-20 w-20 object-cover rounded-md border border-gray-700"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="spotifyUrl" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Spotify URL
          </label>
          <Input
            id="spotifyUrl"
            value={formData.spotifyUrl}
            onChange={handleChange}
            placeholder="https://open.spotify.com/artist/..."
            className="mt-1"
          />
        </div>
        <div>
          <label htmlFor="instagramUrl" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Instagram URL
          </label>
          <Input
            id="instagramUrl"
            value={formData.instagramUrl}
            onChange={handleChange}
            placeholder="https://instagram.com/username"
            className="mt-1"
          />
        </div>
      </div>

      <div className="flex items-center">
        <input
          id="featured"
          type="checkbox"
          checked={Boolean(formData.featured)}
          onChange={(e) => setFormData(prev => ({ ...prev, featured: e.target.checked }))}
          className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
        <label htmlFor="featured" className="ml-2 block text-sm text-gray-700 dark:text-gray-200">
          Feature this artist on homepage
        </label>
      </div>

      <div className="space-y-3 pt-2 border-t border-gray-800">
        <div className="flex justify-between items-center">
          <h3 className="text-base font-medium">Plans</h3>
          <Button
            type="button"
            size="sm"
            onClick={() => setShowAddPlan(true)}
            className="bg-green-600 hover:bg-green-700"
          >
            Add Plan
          </Button>
        </div>

        {showAddPlan && (
          <div className="p-4 border border-gray-700 rounded-lg space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Plan Type
                </label>
                <select
                  value={newPlan.type}
                  onChange={handlePlanTypeChange}
                  className="mt-1 block w-full rounded-md border bg-gray-800 border-gray-700 px-3 py-2 text-sm text-white"
                >
                  <option value="">Select a plan</option>
                  <option value="basic">Basic Plan (₹99)</option>
                  <option value="pro">Pro Plan (₹599)</option>
                  <option value="premium">Premium Plan (₹1199)</option>
                  <option value="aoc">AOC Plan (₹499)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Payment Status
                </label>
                <select
                  value={newPlan.paymentStatus}
                  onChange={(e) => setNewPlan(prev => ({ ...prev, paymentStatus: e.target.value }))}
                  className="mt-1 block w-full rounded-md border bg-gray-800 border-gray-700 px-3 py-2 text-sm text-white"
                >
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Start Date
                </label>
                <input
                  type="date"
                  value={newPlan.startDate}
                  onChange={(e) => setNewPlan(prev => ({ ...prev, startDate: e.target.value }))}
                  className="mt-1 block w-full rounded-md border border-gray-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                  End Date (Optional)
                </label>
                <input
                  type="date"
                  value={newPlan.endDate}
                  onChange={(e) => setNewPlan(prev => ({ ...prev, endDate: e.target.value }))}
                  className="mt-1 block w-full rounded-md border border-gray-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={newPlan.autoRenew}
                  onChange={(e) => setNewPlan(prev => ({ ...prev, autoRenew: e.target.checked }))}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600"
                />
                <label className="ml-2 block text-sm text-gray-700 dark:text-gray-200">
                  Auto-renew
                </label>
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddPlan(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleAddPlan}
                disabled={!newPlan.type || !newPlan.startDate}
                className="bg-green-600 hover:bg-green-700"
              >
                Add Plan
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {formData.plans.map((plan, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-800/70 border border-gray-700 rounded-lg">
              <div>
                <div className="font-medium capitalize text-sm">{plan.type} - ₹{plan.price || getPlanPrice(plan.type)}</div>
                <div className="text-xs text-gray-400">
                  <span>{new Date(plan.startDate).toLocaleDateString()}</span>
                  {plan.endDate && <span> - {new Date(plan.endDate).toLocaleDateString()}</span>}
                </div>
                <div className="flex space-x-2 mt-1">
                  <span className="px-2 py-0.5 text-xs rounded-full bg-green-900/50 text-green-300">
                    {plan.status}
                  </span>
                  <span className="px-2 py-0.5 text-xs rounded-full bg-gray-900 text-gray-300">
                    Payment: {plan.paymentStatus}
                  </span>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => updatePlanPaymentStatus(index, 'completed')}
                  disabled={plan.paymentStatus === 'completed'}
                >
                  Mark Paid
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemovePlan(index)}
                  className="text-red-400 hover:text-red-300"
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-3 border-t border-gray-800">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading} className="bg-purple-600 hover:bg-purple-700">
          {isLoading ? 'Saving...' : artist?._id ? 'Update Artist' : 'Create Artist'}
        </Button>
      </div>
    </form>
  );
}
