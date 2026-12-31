import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { requestJson } from '@/lib/http-client';

// Async thunk for fetching analytics data
export const fetchAnalytics = createAsyncThunk(
  'analytics/fetchAnalytics',
  async (artistId = '', { rejectWithValue, signal }) => {
    try {
      const url = artistId
        ? `/api/analytics?artist=${encodeURIComponent(artistId)}&limit=1000`
        : '/api/analytics?limit=1000';

      const data = await requestJson(url, {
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
      state.artists = payload.artists || [];
      state.currentArtist = payload.currentArtist || null;
      state.loading = false;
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
        state.loading = true;
        state.error = null;
        // Set isFiltering based on whether we're filtering by artist
        state.isFiltering = !!action.meta.arg;
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.loading = false;
        state.analyticsData = action.payload.analytics || [];
        state.recentReports = action.payload.recentReports || [];
        state.reportTimeline = action.payload.reportTimeline || [];
        state.currentArtist = action.payload.currentArtist || null;

        // Only update artists list if returned
        if (action.payload.artists && (action.payload.artists.length > 0 || !state.isFiltering)) {
          state.artists = action.payload.artists;
        }

        state.isFiltering = false;
        state.lastFetched = Date.now();
      })
      .addCase(fetchAnalytics.rejected, (state, action) => {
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