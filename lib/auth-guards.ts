import { getServerSession } from 'next-auth/next';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'agent';
  status: 'active' | 'disabled';
}

export async function getAuthSession(): Promise<AuthenticatedUser | null> {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return null;
  }
  const user = session.user as any;
  if (user.status === 'disabled') {
    return null;
  }
  return {
    id: user.id,
    name: user.name || '',
    email: user.email || '',
    role: user.role,
    status: user.status,
  };
}

export async function requireAuth(): Promise<{ user: AuthenticatedUser } | { response: NextResponse }> {
  const user = await getAuthSession();
  if (!user) {
    return {
      response: NextResponse.json({ error: 'Unauthorized. Authentication required.' }, { status: 401 }),
    };
  }
  return { user };
}

export async function requireRole(
  requiredRole: 'admin' | 'agent'
): Promise<{ user: AuthenticatedUser } | { response: NextResponse }> {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth;
  }
  if (requiredRole === 'admin' && auth.user.role !== 'admin') {
    return {
      response: NextResponse.json({ error: 'Forbidden. Admin privileges required.' }, { status: 403 }),
    };
  }
  return auth;
}
