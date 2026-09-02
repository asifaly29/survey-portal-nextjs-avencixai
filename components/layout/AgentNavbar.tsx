'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { NotificationBell } from './NotificationBell';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Target, Layers, History, LogOut } from 'lucide-react';

export const AgentNavbar: React.FC = () => {
  const pathname = usePathname();
  const { data: session } = useSession();

  const navItems = [
    { label: 'My Campaigns', href: '/agent', icon: Target },
    { label: 'Assigned Templates', href: '/agent/templates', icon: Layers },
    { label: 'My Submissions', href: '/agent/submissions', icon: History },
  ];

  return (
    <header className="bg-slate-900 text-white sticky top-0 z-40 border-b border-slate-800 shadow-md">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <Link href="/agent" className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg bg-sky-500 flex items-center justify-center font-black text-slate-950 text-base shadow">
              A
            </div>
            <span className="font-extrabold text-base tracking-tight text-white">
              Avencix<span className="text-sky-400">AI</span>
            </span>
            <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-emerald-500/20 text-emerald-300 rounded border border-emerald-400/30">
              Agent
            </span>
          </Link>

          <div className="flex items-center space-x-2">
            <ThemeToggle />
            <NotificationBell />
            <span className="text-xs text-slate-300 font-semibold hidden sm:inline max-w-[100px] truncate">
              {session?.user?.name || 'Agent'}
            </span>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar at top */}
        <div className="flex items-center justify-around py-2 border-t border-slate-800 text-xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 mr-1.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
};
