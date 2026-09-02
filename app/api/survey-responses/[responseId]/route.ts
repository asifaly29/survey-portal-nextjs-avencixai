import connectToDatabase from '@/lib/db';
import { SurveyResponse } from '@/lib/models/SurveyResponse';
import { SurveyTemplate } from '@/lib/models/SurveyTemplate';
import { Campaign } from '@/lib/models/Campaign';
import { User } from '@/lib/models/User';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: { responseId: string } }
) {
  try {
    await connectToDatabase();
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { responseId } = params;

    // Fetch the response with populated references
    const response = await SurveyResponse.findById(responseId)
      .populate('surveyTemplateId')
      .populate('campaignId')
      .populate('submittedBy', 'name email');

    if (!response) {
      return NextResponse.json({ error: 'Response not found' }, { status: 404 });
    }

    // Authorization check: user must be the one who submitted it, or admin
    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;
    if (userRole !== 'admin' && response.submittedBy._id.toString() !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json(response);
  } catch (err: any) {
    console.error('Error fetching response:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
