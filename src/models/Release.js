// src/models/Release.js
import mongoose from 'mongoose';

const ReleaseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide the release title'],
    trim: true,
  },
  description: { 
    type: String,
    trim: true,
  },
  slug: {
    type: String,
    required: [true, 'Please provide a slug'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  artists: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Artist',
    required: [true, 'Please provide at least one artist'],
  }],
  featuringArtists: [{
    name: String,
    spotifyId: String
  }],
  coverImage: {
    type: String,
    required: [true, 'Please provide cover image'],
  },
  releaseDate: {
    type: Date,
    required: [true, 'Please provide release date'],
  },
  spotifyUrl: String,
  spotifyTrackId: {
    type: String,
    index: true,
  },
  spotifyAlbumId: String,
  landrTrackId: {
    type: String,
    index: true,
  },
  landrTitle: String,
  upc: String,
  duration_ms: Number,
  isrc: {
    type: String,
    index: true,
  },
  popularity: Number,
  appleMusicUrl: String,
  youtubeUrl: String,
  royaltyPercentage: {
    type: Number,
    min: 0,
    max: 100,
    default: 100
  },
  featured: {
    type: Boolean,
    default: false,
  },
  type: {
    type: String,
    enum: ['Single', 'EP', 'Album'],
    default: 'Single',
  },
  metadataSource: {
    type: String,
    enum: ['manual', 'spotify', 'deezer', 'itunes', 'csv_fallback'],
    default: 'manual',
  },
  needsSpotifySync: {
    type: Boolean,
    default: false,
    index: true,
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

ReleaseSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Compound & sort indexes to eliminate COLLSCAN+SORT on catalog and artist profile queries
ReleaseSchema.index({ releaseDate: -1 });
ReleaseSchema.index({ artists: 1, releaseDate: -1 });
ReleaseSchema.index({ type: 1, releaseDate: -1 });
ReleaseSchema.index({ popularity: -1 });

export default mongoose.models.Release || mongoose.model('Release', ReleaseSchema);

