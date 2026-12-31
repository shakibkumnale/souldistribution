import mongoose from 'mongoose';

/**
 * Audit & version ledger for uploaded monthly/yearly streaming and royalty reports.
 * Preserves upload lineage, checksums for duplicate detection, reporting period bounds,
 * warnings/errors, and replacement relationships without overwriting historical reports.
 */
const ReportUploadSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true,
    trim: true,
  },
  reportKind: {
    type: String,
    enum: ['royalties', 'trends', 'json_backup'],
    required: true,
    index: true,
  },
  sourceFormat: {
    type: String,
    default: 'unknown',
  },
  checksumSha256: {
    type: String,
    required: true,
    index: true,
  },
  byteSize: {
    type: Number,
    default: 0,
  },
  version: {
    type: Number,
    default: 1,
  },
  replaceOverlappingDates: {
    type: Boolean,
    default: false,
  },
  supersedesId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ReportUpload',
    default: null,
  },
  status: {
    type: String,
    enum: ['processing', 'completed', 'completed_with_warnings', 'duplicate_skipped', 'failed', 'superseded'],
    default: 'processing',
    index: true,
  },
  reportingPeriodStart: {
    type: Date,
    default: null,
  },
  reportingPeriodEnd: {
    type: Date,
    default: null,
  },
  currency: {
    type: String,
    default: 'USD',
  },
  rowCount: { type: Number, default: 0 },
  insertedCount: { type: Number, default: 0 },
  updatedCount: { type: Number, default: 0 },
  skippedCount: { type: Number, default: 0 },
  unmatchedCount: { type: Number, default: 0 },
  warningCount: { type: Number, default: 0 },
  errorCount: { type: Number, default: 0 },
  warnings: {
    type: [String],
    default: [],
  },
  errorMessages: {
    type: [String],
    default: [],
  },
  uploadedBy: {
    type: String,
    default: 'admin',
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  completedAt: {
    type: Date,
    default: null,
  },
});

ReportUploadSchema.index({ reportKind: 1, checksumSha256: 1, uploadedAt: -1 });
ReportUploadSchema.index({ filename: 1, version: -1 });

export default mongoose.models.ReportUpload || mongoose.model('ReportUpload', ReportUploadSchema);
