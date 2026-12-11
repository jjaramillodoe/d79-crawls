import mongoose, { Schema, type Document } from 'mongoose';

/** When public sign-ups open, for sessions and crawls alike. One document per season. */
export interface IRegistrationSettings extends Document {
  key: string;
  opensAt: Date;
}

const RegistrationSettingsSchema = new Schema<IRegistrationSettings>(
  {
    key: { type: String, required: true, unique: true },
    opensAt: { type: Date, required: true },
  },
  { timestamps: true },
);

export default (mongoose.models.RegistrationSettings as mongoose.Model<IRegistrationSettings>) ||
  mongoose.model<IRegistrationSettings>('RegistrationSettings', RegistrationSettingsSchema);
