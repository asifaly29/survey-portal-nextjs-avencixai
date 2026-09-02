import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICampaign extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  surveyTemplateId: mongoose.Types.ObjectId;
  surveyTemplateVersion: number;
  startDate: Date;
  endDate: Date;
  targetLocation: string;
  targetResponseCount: number;
  assignedAgents: mongoose.Types.ObjectId[];
  status: 'active' | 'completed' | 'paused';
  createdAt: Date;
  updatedAt: Date;
}

const CampaignSchema = new Schema<ICampaign>(
  {
    name: { type: String, required: true, trim: true },
    surveyTemplateId: { type: Schema.Types.ObjectId, ref: 'SurveyTemplate', required: true },
    surveyTemplateVersion: { type: Number, required: true, default: 1 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    targetLocation: { type: String, required: true, trim: true },
    targetResponseCount: { type: Number, required: true, default: 100 },
    assignedAgents: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['active', 'completed', 'paused'], default: 'active', required: true },
  },
  { timestamps: true }
);

export const Campaign: Model<ICampaign> =
  mongoose.models.Campaign || mongoose.model<ICampaign>('Campaign', CampaignSchema);
export default Campaign;
