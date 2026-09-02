import connectToDatabase from '@/lib/db';
import { SurveyResponse } from '@/lib/models/SurveyResponse';
import { Campaign } from '@/lib/models/Campaign';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const session = await getServerSession(authOptions);

    if (!session || !(session.user as any).role || (session.user as any).role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: campaignId } = params;

    // Verify campaign exists
    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    // Fetch all responses for this campaign
    const responses = await SurveyResponse.find({ campaignId })
      .populate('submittedBy', 'name email')
      .populate('surveyTemplateId', 'title')
      .sort({ submittedAt: -1 });

    return NextResponse.json(responses);
  } catch (err: any) {
    console.error('Error fetching campaign responses:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
