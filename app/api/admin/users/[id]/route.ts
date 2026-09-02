import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import User from '@/lib/models/User';
import Campaign from '@/lib/models/Campaign';
import bcrypt from 'bcryptjs';
import { requireRole } from '@/lib/auth-guards';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const body = await req.json();
    const { name, email, role, status, password } = body;

    const user = await User.findById(params.id);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (email && email.toLowerCase().trim() !== user.email) {
      const existing = await User.findOne({ email: email.toLowerCase().trim(), _id: { $ne: user._id } });
      if (existing) {
        return NextResponse.json({ error: 'Email address already in use by another user' }, { status: 400 });
      }
      user.email = email.toLowerCase().trim();
    }

    if (name) user.name = name.trim();
    if (role) user.role = role;
    if (status) user.status = status;

    if (password && password.trim().length > 0) {
      user.passwordHash = await bcrypt.hash(password.trim(), 10);
    }

    await user.save();

    const userObj = user.toObject();
    delete (userObj as any).passwordHash;

    return NextResponse.json(userObj);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const user = await User.findById(params.id);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Do NOT delete submitted surveyResponses. Keep historical data intact.
    // Remove user ID from assignedAgents in any active/paused/completed campaigns.
    await Campaign.updateMany(
      { assignedAgents: user._id },
      { $pull: { assignedAgents: user._id } }
    );

    // Delete user document from MongoDB
    await User.findByIdAndDelete(params.id);

    return NextResponse.json({ message: 'User account permanently deleted from database.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete user' }, { status: 500 });
  }
}
