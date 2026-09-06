import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import SurveyResponse from '@/lib/models/SurveyResponse';
import Campaign from '@/lib/models/Campaign';
import User from '@/lib/models/User';
import SurveyTemplate from '@/lib/models/SurveyTemplate';
import { requireRole } from '@/lib/auth-guards';
import mongoose from 'mongoose';

export async function GET(req: Request) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const campaignIdFilter = searchParams.get('campaignId');

    const matchQuery: any = {};
    if (campaignIdFilter) {
      matchQuery.campaignId = new mongoose.Types.ObjectId(campaignIdFilter);
    }

    // 1. Response Volume Over Time (MongoDB Aggregation Pipeline)
    const volumeOverTimeRaw = await SurveyResponse.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const volumeOverTime = volumeOverTimeRaw.map((item) => ({
      date: item._id,
      count: item.count,
    }));

    // 2. Submissions by Survey Template Category (MongoDB Aggregation Pipeline)
    const categoryBreakdownRaw = await SurveyResponse.aggregate([
      { $match: matchQuery },
      {
        $lookup: {
          from: 'surveytemplates',
          localField: 'surveyTemplateId',
          foreignField: '_id',
          as: 'template',
        },
      },
      { $unwind: '$template' },
      {
        $group: {
          _id: '$template.category',
          value: { $sum: 1 },
        },
      },
    ]);

    const categoryBreakdown = categoryBreakdownRaw.map((item) => ({
      name: item._id || 'general',
      value: item.value,
    }));

    // 3. Campaign Target vs Actual Completion Rates
    const campaigns = await Campaign.find(campaignIdFilter ? { _id: campaignIdFilter } : {});
    const completionRates = await Promise.all(
      campaigns.map(async (camp) => {
        const actual = await SurveyResponse.countDocuments({ campaignId: camp._id });
        return {
          campaign: camp.name,
          target: camp.targetResponseCount,
          actual,
          percentage: Math.min(100, Math.round((actual / camp.targetResponseCount) * 100)),
        };
      })
    );

    // 4. GPS Map Points with populated submission metadata
    const rawResponses = await SurveyResponse.find(matchQuery)
      .populate('submittedBy', 'name email')
      .populate('campaignId', 'name')
      .populate('surveyTemplateId', 'category title')
      .select('location submittedBy campaignId surveyTemplateId submittedAt answers')
      .limit(100);

    const mapPoints = rawResponses
      .filter(
        (r) =>
          r.location &&
          Number.isFinite(r.location.lat) &&
          Number.isFinite(r.location.lng)
      )
      .map((r) => ({
        _id: r._id.toString(),
        lat: r.location!.lat,
        lng: r.location!.lng,
        submittedBy: r.submittedBy
          ? { name: (r.submittedBy as any).name, email: (r.submittedBy as any).email }
          : { name: 'Deleted Agent', email: 'N/A' },
        submittedAt: r.submittedAt.toISOString(),
        campaignName: r.campaignId ? (r.campaignId as any).name : 'Survey Campaign',
        category: r.surveyTemplateId ? (r.surveyTemplateId as any).category : 'general',
      }));

    // 5. Overview KPI Summary Stats
    const totalActiveCampaigns = await Campaign.countDocuments({ status: 'active' });
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const responsesToday = await SurveyResponse.countDocuments({ submittedAt: { $gte: todayStart } });

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);
    const responsesThisWeek = await SurveyResponse.countDocuments({ submittedAt: { $gte: weekStart } });

    const activeAgentsCount = await User.countDocuments({ role: 'agent', status: 'active' });

    return NextResponse.json({
      volumeOverTime,
      categoryBreakdown,
      completionRates,
      mapPoints,
      overviewStats: {
        activeCampaigns: totalActiveCampaigns,
        responsesToday,
        responsesThisWeek,
        activeAgents: activeAgentsCount,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch analytics' }, { status: 500 });
  }
}
