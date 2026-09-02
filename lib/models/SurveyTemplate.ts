import mongoose, { Schema, Document, Model } from 'mongoose';

export type QuestionType =
  | 'text'
  | 'number'
  | 'single_choice'
  | 'multi_choice'
  | 'rating'
  | 'photo'
  | 'document'
  | 'gps_location'
  | 'date';

export interface IQuestion {
  id: string;
  label: string;
  type: QuestionType;
  required: boolean;
  options?: string[];
  conditionalOn?: {
    questionId: string;
    equals: any;
  };
}

export interface ISurveyTemplate extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  category: string;
  createdBy: mongoose.Types.ObjectId;
  status: 'draft' | 'active' | 'archived';
  version: number;
  questions: IQuestion[];
  createdAt: Date;
  updatedAt: Date;
}

const QuestionSchema = new Schema<IQuestion>(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'text',
        'number',
        'single_choice',
        'multi_choice',
        'rating',
        'photo',
        'document',
        'gps_location',
        'date',
      ],
      required: true,
    },
    required: { type: Boolean, default: false },
    options: [{ type: String }],
    conditionalOn: {
      questionId: { type: String },
      equals: { type: Schema.Types.Mixed },
    },
  },
  { _id: false }
);

const SurveyTemplateSchema = new Schema<ISurveyTemplate>(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, default: 'general' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['draft', 'active', 'archived'], default: 'draft', required: true },
    version: { type: Number, default: 1, required: true },
    questions: [QuestionSchema],
  },
  { timestamps: true }
);

export const SurveyTemplate: Model<ISurveyTemplate> =
  mongoose.models.SurveyTemplate || mongoose.model<ISurveyTemplate>('SurveyTemplate', SurveyTemplateSchema);
export default SurveyTemplate;
