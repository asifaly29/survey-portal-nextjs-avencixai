import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import SurveyTemplate from '@/lib/models/SurveyTemplate';
import User from '@/lib/models/User';
import Campaign from '@/lib/models/Campaign';
import { requireAuth } from '@/lib/auth-guards';
import { isTemplateLocked } from '@/lib/survey-lock';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    if (auth.user.role === 'agent') {
      const user = await User.findById(auth.user.id);
      const assignedCampaignIds = user?.assignedCampaigns || [];
      const isAssigned = await Campaign.exists({
        _id: { $in: assignedCampaignIds },
        surveyTemplateId: params.id,
      });

      if (!isAssigned) {
        return NextResponse.json(
          { error: 'Forbidden. You only have access to templates tied to your assigned campaigns.' },
          { status: 403 }
        );
      }
    }

    const template = await SurveyTemplate.findById(params.id).populate('createdBy', 'name email');
    if (!template) {
      return NextResponse.json({ error: 'Survey template not found' }, { status: 404 });
    }

    const lockInfo = await isTemplateLocked(template._id);

    return NextResponse.json({
      ...template.toObject(),
      isLocked: lockInfo.isLocked,
      lockReason: lockInfo.reason,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch survey template' }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  if (auth.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden. Admin privileges required to edit templates.' }, { status: 403 });
  }

  try {
    await connectToDatabase();
    const body = await req.json();
    const template = await SurveyTemplate.findById(params.id);
    if (!template) {
      return NextResponse.json({ error: 'Survey template not found' }, { status: 404 });
    }

    // Check version lock rule
    const lockInfo = await isTemplateLocked(template._id);
    if (lockInfo.isLocked) {
      return NextResponse.json(
        {
          error:
            'Template question structure is locked because active campaigns or submitted responses depend on it. Please clone to a new version (v' +
            (template.version + 1) +
            ') to make edits.',
          isLocked: true,
        },
        { status: 403 }
      );
    }

    if (body.title) template.title = body.title;
    if (body.category) template.category = body.category;
    if (body.questions) template.questions = body.questions;
    if (body.status) template.status = body.status;

    await template.save();
    return NextResponse.json(template);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update survey template' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  return PUT(req, { params });
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  if (auth.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden. Admin privileges required to delete templates.' }, { status: 403 });
  }

  try {
    await connectToDatabase();
    const template = await SurveyTemplate.findById(params.id);
    if (!template) {
      return NextResponse.json({ error: 'Survey template not found' }, { status: 404 });
    }

    // Check if referenced by any campaign
    const linkedCampaigns = await Campaign.countDocuments({ surveyTemplateId: params.id });
    if (linkedCampaigns > 0) {
      return NextResponse.json(
        {
          error: `This template is used by ${linkedCampaigns} campaign(s) — remove or reassign those campaigns first, or archive the template instead of deleting it.`,
          linkedCampaigns,
        },
        { status: 400 }
      );
    }

    await SurveyTemplate.findByIdAndDelete(params.id);
    return NextResponse.json({ message: 'Template deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete survey template' }, { status: 500 });
  }
}
