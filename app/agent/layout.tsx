import React from 'react';
import { AgentNavbar } from '@/components/layout/AgentNavbar';

export default function AgentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AgentNavbar />
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6">{children}</main>
    </div>
  );
}
