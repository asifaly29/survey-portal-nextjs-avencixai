import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import SurveyResponse from '@/lib/models/SurveyResponse';
import Campaign from '@/lib/models/Campaign';
import Notification from '@/lib/models/Notification';
import { requireAuth } from '@/lib/auth-guards';

export async function GET(req: Request) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    
    // Data Scoping: filter by submittedBy = auth.user.id (or all if admin)
    const query = auth.user.role === 'admin' ? {} : { submittedBy: auth.user.id };

    const submissions = await SurveyResponse.find(query)
      .populate('campaignId', 'name targetLocation')
      .populate('surveyTemplateId', 'title category version')
      .sort({ submittedAt: -1 });

    return NextResponse.json(submissions);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch submissions' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const body = await req.json();
    const { campaignId, answers, location, attachments } = body;

    if (!campaignId || !answers) {
      return NextResponse.json({ error: 'campaignId and answers object are required' }, { status: 400 });
    }

    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    const responseDoc = new SurveyResponse({
      surveyTemplateId: campaign.surveyTemplateId,
      surveyTemplateVersion: campaign.surveyTemplateVersion,
      campaignId: campaign._id,
      submittedBy: auth.user.id,
      location: location || undefined,
      answers: answers || {},
      attachments: attachments || [],
      submittedAt: new Date(),
      syncStatus: 'synced',
    });

    await responseDoc.save();

    // Check if target response count hit
    const currentTotal = await SurveyResponse.countDocuments({ campaignId: campaign._id });

    if (currentTotal >= campaign.targetResponseCount) {
      await Notification.create({
        type: 'campaign_target_hit',
        message: `Campaign "${campaign.name}" has reached its target goal of ${campaign.targetResponseCount} responses!`,
        relatedCampaignId: campaign._id,
        forRole: 'all',
      });
    }

    return NextResponse.json(responseDoc, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to record response submission' }, { status: 500 });
  }
}
