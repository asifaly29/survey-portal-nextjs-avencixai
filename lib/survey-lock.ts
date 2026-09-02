import connectToDatabase from '@/lib/db';
import SurveyTemplate, { ISurveyTemplate } from '@/lib/models/SurveyTemplate';
import Campaign from '@/lib/models/Campaign';
import SurveyResponse from '@/lib/models/SurveyResponse';
import mongoose from 'mongoose';

/**
 * Checks if a survey template is locked (i.e. has active linked campaigns or submitted responses).
 */
export async function isTemplateLocked(templateId: string | mongoose.Types.ObjectId): Promise<{
  isLocked: boolean;
  reason?: string;
  campaignCount: number;
  responseCount: number;
}> {
  await connectToDatabase();

  const campaignCount = await Campaign.countDocuments({ surveyTemplateId: templateId });
  const responseCount = await SurveyResponse.countDocuments({ surveyTemplateId: templateId });

  const isLocked = campaignCount > 0 || responseCount > 0;
  let reason: string | undefined;

  if (campaignCount > 0 && responseCount > 0) {
    reason = `Template is locked because it is linked to ${campaignCount} campaign(s) and has ${responseCount} response(s).`;
  } else if (campaignCount > 0) {
    reason = `Template is locked because it is linked to ${campaignCount} campaign(s).`;
  } else if (responseCount > 0) {
    reason = `Template is locked because it has ${responseCount} recorded response(s).`;
  }

  return { isLocked, reason, campaignCount, responseCount };
}

/**
 * Clones a locked template to create a new version (version N + 1).
 */
export async function cloneTemplateToNewVersion(
  templateId: string | mongoose.Types.ObjectId,
  userId: string | mongoose.Types.ObjectId
): Promise<ISurveyTemplate> {
  await connectToDatabase();

  const existingTemplate = await SurveyTemplate.findById(templateId);
  if (!existingTemplate) {
    throw new Error('Survey template not found');
  }

  // Find highest version number for this template title/category
  const highestVersionTemplate = await SurveyTemplate.findOne({
    title: existingTemplate.title,
    category: existingTemplate.category,
  })
    .sort({ version: -1 })
    .exec();

  const nextVersion = highestVersionTemplate ? highestVersionTemplate.version + 1 : existingTemplate.version + 1;

  const newTemplate = new SurveyTemplate({
    title: existingTemplate.title,
    category: existingTemplate.category,
    createdBy: userId,
    status: 'draft',
    version: nextVersion,
    questions: existingTemplate.questions.map((q) => ({ ...q })),
  });

  await newTemplate.save();
  return newTemplate;
}
