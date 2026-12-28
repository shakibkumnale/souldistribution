import mongoose from 'mongoose';

const PendingSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['royalty_track', 'trends_track', 'artist'],
    default: 'royalty_track',
  },
  isrc: {
    type: String,
    index: true,
  },
  upc: String,
  landrTrackId: {
    type: String,
    index: true,
  },
  title: String,
  album: String,
  primaryArtist: String,
  featuredArtist: String,
  releaseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Release',
  },
  artistId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Artist',
  },
  spotifyArtistId: String,
  reason: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'resolved', 'failed'],
    default: 'pending',
    index: true,
  },
  retryCount: {
    type: Number,
    default: 0,
  },
  lastError: String,
  lastAttemptAt: Date,
  nextRetryAfter: Date,
  snapshotData: {
    date: Date,
    streams: {
      count: Number,
      percentage: Number,
      change: Number,
      changePercentage: Number,
    },
    downloads: {
      count: Number,
      percentage: Number,
      change: Number,
      changePercentage: Number,
    },
    views: {
      count: Number,
      percentage: Number,
      change: Number,
      changePercentage: Number,
    },
    reportFile: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

PendingSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.models.Pending || mongoose.model('Pending', PendingSchema);
