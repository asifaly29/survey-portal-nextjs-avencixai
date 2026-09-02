import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import SurveyTemplate from '@/lib/models/SurveyTemplate';
import User from '@/lib/models/User';
import Campaign from '@/lib/models/Campaign';
import { requireAuth } from '@/lib/auth-guards';
import { isTemplateLocked, cloneTemplateToNewVersion } from '@/lib/survey-lock';

export async function GET(req: Request) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    let templates: any[] = [];

    if (auth.user.role === 'agent') {
      const user = await User.findById(auth.user.id);
      const assignedCampaignIds = user?.assignedCampaigns || [];
      const campaigns = await Campaign.find({ _id: { $in: assignedCampaignIds } });
      const templateIds = campaigns.map((c) => c.surveyTemplateId);
      templates = await SurveyTemplate.find({ _id: { $in: templateIds } })
        .sort({ updatedAt: -1 })
        .populate('createdBy', 'name email');
    } else {
      templates = await SurveyTemplate.find({})
        .sort({ updatedAt: -1 })
        .populate('createdBy', 'name email');
    }

    // Enrich templates with lock status
    const enriched = await Promise.all(
      templates.map(async (tmpl) => {
        const lockInfo = await isTemplateLocked(tmpl._id);
        return {
          ...tmpl.toObject(),
          isLocked: lockInfo.isLocked,
          lockReason: lockInfo.reason,
        };
      })
    );

    return NextResponse.json(enriched);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch survey templates' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  if (auth.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden. Admin privileges required to create or modify templates.' }, { status: 403 });
  }

  try {
    await connectToDatabase();
    const body = await req.json();
    const { action, templateId, title, category, questions } = body;

    // Action: Clone template to new version
    if (action === 'clone' && templateId) {
      const cloned = await cloneTemplateToNewVersion(templateId, auth.user.id);
      return NextResponse.json({ message: 'Template cloned successfully', template: cloned }, { status: 201 });
    }

    // Action: Create brand new template
    if (!title || !category || !questions || !Array.isArray(questions)) {
      return NextResponse.json({ error: 'Title, category, and questions array are required' }, { status: 400 });
    }

    const template = new SurveyTemplate({
      title,
      category,
      questions,
      createdBy: auth.user.id,
      version: 1,
      status: 'active',
    });

    await template.save();
    return NextResponse.json(template, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create survey template' }, { status: 500 });
  }
}
