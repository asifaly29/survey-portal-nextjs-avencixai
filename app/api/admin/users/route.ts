import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import User from '@/lib/models/User';
import bcrypt from 'bcryptjs';
import { requireRole } from '@/lib/auth-guards';

export async function GET(req: Request) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const users = await User.find({})
      .select('-passwordHash')
      .populate('assignedCampaigns', 'name status')
      .sort({ createdAt: -1 });

    return NextResponse.json(users);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch users' }, { status: 500 });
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
    const { name, email, password, role } = body;

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email, and password are required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email: normalizedEmail,
      passwordHash,
      role: role === 'admin' ? 'admin' : 'agent',
      status: 'active',
      assignedCampaigns: [],
    });

    await user.save();

    const userObj = user.toObject();
    delete (userObj as any).passwordHash;

    return NextResponse.json(userObj, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create user' }, { status: 500 });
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
    const { userId, status, role, assignedCampaigns } = body;

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (status) user.status = status;
    if (role) user.role = role;
    if (assignedCampaigns && Array.isArray(assignedCampaigns)) {
      user.assignedCampaigns = assignedCampaigns;
    }

    await user.save();

    const userObj = user.toObject();
    delete (userObj as any).passwordHash;

    return NextResponse.json(userObj);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update user' }, { status: 500 });
  }
}
