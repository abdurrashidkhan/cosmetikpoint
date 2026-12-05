import mongoose, { Schema, type Model, type Types } from 'mongoose';
import type { UserRole } from '../usersSchema';

// ============================================================================
// Interfaces
// ============================================================================

export interface IArchiveUser {
  originalUserId: Types.ObjectId;
  displayName: string;
  userNumber?: string;
  email: string;
  emailVerified: boolean;
  photoURL: string;
  role: UserRole;
  archivedAt: Date;
  deletedBy: string;
  reason?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// ============================================================================
// Schema (`archive_user` collection)
// ============================================================================

const archiveUserSchema = new Schema<IArchiveUser>(
  {
    originalUserId: { type: Schema.Types.ObjectId, required: true, index: true },
    displayName: { type: String, required: true, trim: true },
    userNumber: { type: String, trim: true, default: '' },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    emailVerified: { type: Boolean, default: false },
    photoURL: { type: String, default: '', trim: true },
    role: {
      type: String,
      enum: ['user', 'customer', 'seller', 'moderator', 'admin', 'developer', 'ceo', 'founder'],
      default: 'user',
    },
    archivedAt: { type: Date, default: Date.now },
    deletedBy: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    reason: { type: String, trim: true },
  },
  {
    timestamps: true,
    collection: 'archive_user',
  },
);

const ArchiveUser: Model<IArchiveUser> =
  (mongoose.models.archive_user as Model<IArchiveUser>) ||
  mongoose.model<IArchiveUser>('archive_user', archiveUserSchema);

export default ArchiveUser;
