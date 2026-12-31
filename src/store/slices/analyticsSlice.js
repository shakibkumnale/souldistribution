import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { requestJson } from '@/lib/http-client';

// Async thunk for fetching analytics data
export const fetchAnalytics = createAsyncThunk(
  'analytics/fetchAnalytics',
  async (arg = '', { rejectWithValue, signal }) => {
    try {
      const options =
        arg && typeof arg === 'object'
          ? arg
          : { artistId: typeof arg === 'string' ? arg : '' };
      const artistId = options.artistId || '';
      const params = new URLSearchParams({ limit: '1000' });
      if (artistId) params.set('artist', artistId);
      if (options.skipArtists && artistId) params.set('includeArtists', '0');
      if (options.fresh) params.set('fresh', 'true');

      const data = await requestJson(`/api/analytics?${params.toString()}`, {
        signal,
        validate: (payload) => payload && typeof payload === 'object',
      });
      return data;
    } catch (error) {
      return rejectWithValue(error?.message || 'Failed to fetch analytics data');
    }
  }
);

const initialState = {
  analyticsData: [],
  recentReports: [],
  reportTimeline: [],
  currentArtist: null,
  artists: [],
  loading: false,
  isFiltering: false,
  activeRequestId: null,
  error: null,
  lastFetched: null
};

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    hydrateAnalytics: (state, action) => {
      const payload = action.payload || {};
      state.analyticsData = payload.analytics || [];
      state.recentReports = payload.recentReports || [];
      state.reportTimeline = payload.reportTimeline || [];
      if (Array.isArray(payload.artists) && payload.artists.length > 0) {
        state.artists = payload.artists;
      }
      state.currentArtist = payload.currentArtist || null;
      state.loading = false;
      state.isFiltering = false;
      state.activeRequestId = null;
      state.error = null;
      state.lastFetched = Date.now();
    },
    setArtistFilter: (state, action) => {
      state.artistFilter = action.payload;
    },
    clearAnalyticsError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAnalytics.pending, (state, action) => {
        const argObj = action.meta.arg && typeof action.meta.arg === 'object' ? action.meta.arg : null;
        const artistId = argObj ? argObj.artistId || '' : action.meta.arg || '';
        state.loading = true;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
        state.isFiltering = Boolean(artistId);
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.activeRequestId) return;
        const argObj = action.meta.arg && typeof action.meta.arg === 'object' ? action.meta.arg : null;
        const skipArtists = Boolean(argObj?.skipArtists);

        state.loading = false;
        state.activeRequestId = null;
        state.analyticsData = action.payload.analytics || [];
        state.recentReports = action.payload.recentReports || [];
        state.reportTimeline = action.payload.reportTimeline || [];
        state.currentArtist = action.payload.currentArtist || null;

        // Only update artists list if returned (preserve roster when skipArtists/filtering)
        if (
          Array.isArray(action.payload.artists) &&
          (action.payload.artists.length > 0 || (!state.isFiltering && !skipArtists))
        ) {
          state.artists = action.payload.artists;
        }

        state.isFiltering = false;
        state.lastFetched = Date.now();
      })
      .addCase(fetchAnalytics.rejected, (state, action) => {
        if (action.meta.requestId !== state.activeRequestId) return;
        state.activeRequestId = null;
        if (action.meta?.aborted) {
          state.loading = false;
          state.isFiltering = false;
          return;
        }
        state.loading = false;
        state.error = action.payload || 'Failed to fetch analytics data';
        state.isFiltering = false;
      });
  }
});

export const { hydrateAnalytics, setArtistFilter, clearAnalyticsError } = analyticsSlice.actions;
export default analyticsSlice.reducer;