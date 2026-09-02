import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import Campaign from '@/lib/models/Campaign';
import SurveyTemplate from '@/lib/models/SurveyTemplate';
import User from '@/lib/models/User';
import SurveyResponse from '@/lib/models/SurveyResponse';
import Notification from '@/lib/models/Notification';
import { requireRole } from '@/lib/auth-guards';

export async function GET(req: Request) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const campaigns = await Campaign.find({})
      .populate('surveyTemplateId', 'title category version')
      .populate('assignedAgents', 'name email status')
      .sort({ createdAt: -1 });

    // Enrich campaigns with live submission response counts
    const enriched = await Promise.all(
      campaigns.map(async (camp) => {
        const responseCount = await SurveyResponse.countDocuments({ campaignId: camp._id });
        return {
          ...camp.toObject(),
          responseCount,
          progressPercentage: Math.min(100, Math.round((responseCount / camp.targetResponseCount) * 100)),
        };
      })
    );

    return NextResponse.json(enriched);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch campaigns' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const body = await req.json();
    const { name, surveyTemplateId, startDate, endDate, targetLocation, targetResponseCount, assignedAgents } =
      body;

    if (!name || !surveyTemplateId || !startDate || !endDate || !targetLocation) {
      return NextResponse.json({ error: 'Missing required campaign fields' }, { status: 400 });
    }

    const template = await SurveyTemplate.findById(surveyTemplateId);
    if (!template) {
      return NextResponse.json({ error: 'Selected survey template not found' }, { status: 404 });
    }

    const campaign = new Campaign({
      name,
      surveyTemplateId,
      surveyTemplateVersion: template.version,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      targetLocation,
      targetResponseCount: Number(targetResponseCount) || 100,
      assignedAgents: assignedAgents || [],
      status: 'active',
    });

    await campaign.save();

    // Update assigned agents' assignedCampaigns arrays
    if (assignedAgents && assignedAgents.length > 0) {
      await User.updateMany(
        { _id: { $in: assignedAgents } },
        { $addToSet: { assignedCampaigns: campaign._id } }
      );
    }

    // Create system notification
    await Notification.create({
      type: 'campaign_created',
      message: `New campaign "${campaign.name}" created with target ${campaign.targetResponseCount} responses.`,
      relatedCampaignId: campaign._id,
      forRole: 'all',
    });

    return NextResponse.json(campaign, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create campaign' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const body = await req.json();
    const { campaignId, status, assignedAgents, targetResponseCount, name } = body;

    if (!campaignId) {
      return NextResponse.json({ error: 'campaignId is required' }, { status: 400 });
    }

    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    if (status) campaign.status = status;
    if (targetResponseCount) campaign.targetResponseCount = Number(targetResponseCount);
    if (name) campaign.name = name;

    if (assignedAgents && Array.isArray(assignedAgents)) {
      const oldAgents = campaign.assignedAgents.map((id) => id.toString());
      const newAgents = assignedAgents.map((id: string) => id.toString());
      const added = newAgents.filter((id) => !oldAgents.includes(id));
      const removed = oldAgents.filter((id) => !newAgents.includes(id));

      if (added.length > 0) {
        await User.updateMany(
          { _id: { $in: added } },
          { $addToSet: { assignedCampaigns: campaign._id } }
        );
      }
      if (removed.length > 0) {
        await User.updateMany(
          { _id: { $in: removed } },
          { $pull: { assignedCampaigns: campaign._id } }
        );
      }
      campaign.assignedAgents = assignedAgents;
    }

    await campaign.save();
    return NextResponse.json(campaign);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update campaign' }, { status: 500 });
  }
}
