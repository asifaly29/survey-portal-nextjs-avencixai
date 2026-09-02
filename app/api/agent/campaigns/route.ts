import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import Campaign from '@/lib/models/Campaign';
import SurveyResponse from '@/lib/models/SurveyResponse';
import User from '@/lib/models/User';
import { requireAuth } from '@/lib/auth-guards';

export async function GET(req: Request) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    
    // Data Scoping: Find campaigns assigned to this agent (or all active if admin)
    let campaignQuery: any = { status: 'active' };
    if (auth.user.role === 'agent') {
      campaignQuery.assignedAgents = auth.user.id;
    }

    const campaigns = await Campaign.find(campaignQuery)
      .populate('surveyTemplateId')
      .sort({ startDate: -1 });

    // Enrich with agent's personal submission progress
    const enriched = await Promise.all(
      campaigns.map(async (camp) => {
        const totalCampaignResponses = await SurveyResponse.countDocuments({ campaignId: camp._id });
        const mySubmissionsCount = await SurveyResponse.countDocuments({
          campaignId: camp._id,
          submittedBy: auth.user.id,
        });

        return {
          ...camp.toObject(),
          totalCampaignResponses,
          mySubmissionsCount,
          progressPercentage: Math.min(100, Math.round((totalCampaignResponses / camp.targetResponseCount) * 100)),
        };
      })
    );

    return NextResponse.json(enriched);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch agent campaigns' }, { status: 500 });
  }
}
