import mongoose, { Schema, Document, Model } from 'mongoose';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  type: string;
  message: string;
  relatedCampaignId?: mongoose.Types.ObjectId;
  forRole?: 'admin' | 'agent' | 'all';
  forUserId?: mongoose.Types.ObjectId;
  read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    type: { type: String, required: true },
    message: { type: String, required: true },
    relatedCampaignId: { type: Schema.Types.ObjectId, ref: 'Campaign' },
    forRole: { type: String, enum: ['admin', 'agent', 'all'], default: 'all' },
    forUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Notification: Model<INotification> =
  mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);
export default Notification;
