import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { PickSource, SlotType } from '@/types/sessionPick';

/**
 * One time slot principals can claim for their program's info session.
 * A slot holds at most one program, and a program holds at most one slot of
 * each type; both rules are unique indexes, so racing requests cannot break them.
 */
export interface IPickSlot extends Document {
  date: string;
  time: string;
  type: SlotType;
  programName: string | null;
  source: PickSource | null;
  pickedByName: string | null;
  pickedByEmail: string | null;
  pickedAt: Date | null;
}

const PickSlotSchema = new Schema<IPickSlot>(
  {
    date: { type: String, required: true },
    time: { type: String, required: true },
    type: { type: String, enum: ['daytime', 'evening'], required: true },
    programName: { type: String, default: null },
    source: { type: String, enum: ['principal', 'random', null], default: null },
    pickedByName: { type: String, default: null },
    pickedByEmail: { type: String, default: null },
    pickedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

PickSlotSchema.index({ date: 1, time: 1, type: 1 }, { unique: true });
PickSlotSchema.index(
  { programName: 1, type: 1 },
  { unique: true, partialFilterExpression: { programName: { $type: 'string' } } },
);

/** The private link token each program's principal uses to reach the form. */
export interface IPickInvite extends Document {
  programName: string;
  token: string;
}

const PickInviteSchema = new Schema<IPickInvite>(
  {
    programName: { type: String, required: true, unique: true },
    token: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

/** The one settings document for the round. */
export interface IPickSettings extends Document {
  key: string;
  deadline: Date | null;
  /** Set when the admin closes the round early by drawing the remaining slots. */
  closedAt: Date | null;
  /** When the picks were last copied onto the Session records. */
  appliedAt: Date | null;
  /** The Session records before the first apply, and any it created, so a reset can undo it. */
  beforeApply: {
    at: Date;
    sessions: { id: Types.ObjectId; date: string; time: string }[];
    created: Types.ObjectId[];
  } | null;
}

const PickSettingsSchema = new Schema<IPickSettings>(
  {
    key: { type: String, required: true, unique: true },
    deadline: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    appliedAt: { type: Date, default: null },
    beforeApply: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

export const PickSlot =
  (mongoose.models.PickSlot as mongoose.Model<IPickSlot>) || mongoose.model<IPickSlot>('PickSlot', PickSlotSchema);
export const PickInvite =
  (mongoose.models.PickInvite as mongoose.Model<IPickInvite>) ||
  mongoose.model<IPickInvite>('PickInvite', PickInviteSchema);
export const PickSettings =
  (mongoose.models.PickSettings as mongoose.Model<IPickSettings>) ||
  mongoose.model<IPickSettings>('PickSettings', PickSettingsSchema);
