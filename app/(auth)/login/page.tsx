'use client';

import React, { useState, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, Card } from '@/components/ui';
import { LogIn, Database, UserCheck, ShieldAlert, Sparkles } from 'lucide-react';

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [seedSuccessMsg, setSeedSuccessMsg] = useState('');
  const [isSeeding, setIsSeeding] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await signIn('credentials', {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        setErrorMsg(res.error);
        setIsLoading(false);
      } else {
        router.push('/');
        router.refresh();
      }
    } catch (error: any) {
      setErrorMsg('An unexpected error occurred during sign in.');
      setIsLoading(false);
    }
  };

  const handleSeedDatabase = async () => {
    setIsSeeding(true);
    setSeedSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setSeedSuccessMsg('Database seeded successfully! Demo credentials ready below.');
      } else {
        setErrorMsg(data.error || 'Failed to seed database');
      }
    } catch (err: any) {
      setErrorMsg('Failed to trigger database seeding');
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <Card className="bg-white p-8 space-y-6 shadow-2xl rounded-2xl border-slate-800">
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-start space-x-2">
          <ShieldAlert className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {seedSuccessMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-start space-x-2">
          <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
          <span>{seedSuccessMsg}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@avencix.com"
            className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none"
          />
        </div>

        <Button type="submit" variant="primary" className="w-full py-3 text-sm" isLoading={isLoading}>
          <LogIn className="w-4 h-4 mr-2" /> Sign In to Portal
        </Button>
      </form>

      {/* Quick Fill Demo Credentials */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <p className="text-xs font-semibold text-slate-500 text-center uppercase tracking-wider">
          Quick Demo Fill
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs py-2 bg-slate-50 hover:bg-slate-100"
            onClick={() => {
              setEmail('admin@avencix.com');
              setPassword('admin123');
            }}
          >
            <UserCheck className="w-3.5 h-3.5 mr-1 text-sky-600" /> Admin Demo
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs py-2 bg-slate-50 hover:bg-slate-100"
            onClick={() => {
              setEmail('agent1@avencix.com');
              setPassword('agent123');
            }}
          >
            <UserCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Agent Demo
          </Button>
        </div>

        <div className="pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full text-xs text-slate-500 hover:text-slate-800"
            onClick={handleSeedDatabase}
            isLoading={isSeeding}
          >
            <Database className="w-3.5 h-3.5 mr-1 text-amber-500" /> Click here to seed test database
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-sky-500 font-black text-slate-950 text-2xl shadow-lg shadow-sky-500/30 mb-4">
          A
        </div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">
          Avencix<span className="text-sky-400">AI</span> Survey Platform
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Dynamic CMS-Driven Field Data Collection Portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <Suspense fallback={<div className="bg-white p-8 rounded-2xl shadow-2xl text-center text-slate-400">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
