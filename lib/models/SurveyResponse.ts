import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAttachment {
  questionId: string;
  cloudinaryUrl: string;
  resourceType: 'image' | 'raw';
}

export interface ISurveyResponse extends Document {
  _id: mongoose.Types.ObjectId;
  surveyTemplateId: mongoose.Types.ObjectId;
  surveyTemplateVersion: number;
  campaignId: mongoose.Types.ObjectId;
  submittedBy: mongoose.Types.ObjectId;
  location?: {
    lat: number;
    lng: number;
  };
  answers: Record<string, any>;
  attachments: IAttachment[];
  submittedAt: Date;
  syncStatus: 'synced' | 'pending';
}

const AttachmentSchema = new Schema<IAttachment>(
  {
    questionId: { type: String, required: true },
    cloudinaryUrl: { type: String, required: true },
    resourceType: { type: String, enum: ['image', 'raw'], required: true },
  },
  { _id: false }
);

const SurveyResponseSchema = new Schema<ISurveyResponse>(
  {
    surveyTemplateId: { type: Schema.Types.ObjectId, ref: 'SurveyTemplate', required: true },
    surveyTemplateVersion: { type: Number, required: true },
    campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    answers: { type: Schema.Types.Mixed, default: {} },
    attachments: [AttachmentSchema],
    submittedAt: { type: Date, default: Date.now },
    syncStatus: { type: String, enum: ['synced', 'pending'], default: 'synced' },
  },
  { timestamps: true }
);

export const SurveyResponse: Model<ISurveyResponse> =
  mongoose.models.SurveyResponse || mongoose.model<ISurveyResponse>('SurveyResponse', SurveyResponseSchema);
export default SurveyResponse;
