import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import Notification from '@/lib/models/Notification';
import { requireAuth } from '@/lib/auth-guards';

export async function GET(req: Request) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    
    // Filter notifications for logged-in user role or all
    const notifications = await Notification.find({
      $or: [
        { forRole: 'all' },
        { forRole: auth.user.role },
        { forUserId: auth.user.id },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(30);

    return NextResponse.json(notifications);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    
    await Notification.updateMany(
      {
        $or: [
          { forRole: 'all' },
          { forRole: auth.user.role },
          { forUserId: auth.user.id },
        ],
      },
      { $set: { read: true } }
    );

    return NextResponse.json({ message: 'Notifications marked as read' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update notifications' }, { status: 500 });
  }
}
