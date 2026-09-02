import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import Campaign from '@/lib/models/Campaign';
import User from '@/lib/models/User';
import SurveyResponse from '@/lib/models/SurveyResponse';
import { requireRole } from '@/lib/auth-guards';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const campaign = await Campaign.findById(params.id)
      .populate('surveyTemplateId', 'title category version')
      .populate('assignedAgents', 'name email status');

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    const responseCount = await SurveyResponse.countDocuments({ campaignId: campaign._id });
    const enriched = {
      ...campaign.toObject(),
      responseCount,
      progressPercentage: Math.min(100, Math.round((responseCount / campaign.targetResponseCount) * 100)),
    };

    return NextResponse.json(enriched);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch campaign details' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const body = await req.json();
    const { name, startDate, endDate, targetLocation, targetResponseCount, status, assignedAgents } = body;

    const campaign = await Campaign.findById(params.id);
    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    if (name) campaign.name = name;
    if (startDate) campaign.startDate = new Date(startDate);
    if (endDate) campaign.endDate = new Date(endDate);
    if (targetLocation) campaign.targetLocation = targetLocation;
    if (targetResponseCount !== undefined) campaign.targetResponseCount = Number(targetResponseCount);
    if (status) campaign.status = status;

    if (assignedAgents && Array.isArray(assignedAgents)) {
      const oldAgents = campaign.assignedAgents.map((id) => id.toString());
      const newAgents = assignedAgents.map((id: string) => id.toString());

      const added = newAgents.filter((id) => !oldAgents.includes(id));
      const removed = oldAgents.filter((id) => !newAgents.includes(id));

      // Bi-directional synchronization: Update User.assignedCampaigns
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

    const updated = await Campaign.findById(campaign._id)
      .populate('surveyTemplateId', 'title category version')
      .populate('assignedAgents', 'name email status');

    const responseCount = await SurveyResponse.countDocuments({ campaignId: campaign._id });

    return NextResponse.json({
      ...(updated ? updated.toObject() : campaign.toObject()),
      responseCount,
      progressPercentage: Math.min(100, Math.round((responseCount / campaign.targetResponseCount) * 100)),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update campaign' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const campaign = await Campaign.findById(params.id);

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    const campaignId = campaign._id;
    const campaignName = campaign.name;

    // Remove campaign from all assigned agents' assignedCampaigns arrays
    if (campaign.assignedAgents && campaign.assignedAgents.length > 0) {
      await User.updateMany(
        { _id: { $in: campaign.assignedAgents } },
        { $pull: { assignedCampaigns: campaignId } }
      );
    }

    // Delete all survey responses associated with this campaign
    await SurveyResponse.deleteMany({ campaignId });

    // Delete the campaign
    await Campaign.findByIdAndDelete(params.id);

    return NextResponse.json({ message: `Campaign "${campaignName}" and all associated data deleted successfully` });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete campaign' }, { status: 500 });
  }
}
