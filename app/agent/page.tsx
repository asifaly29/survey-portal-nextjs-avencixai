'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button, Badge, ErrorState, LoadingState } from '@/components/ui';
import { fetchJson } from '@/lib/client-fetch';
import Link from 'next/link';
import { Target, MapPin, ClipboardList, CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';

export default function AgentDashboardPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadAgentCampaigns = async () => {
    setIsLoading(true);
    setError(false);
      try {
        setCampaigns(await fetchJson<any[]>('/api/agent/campaigns'));
      } catch (err) {
        console.error('Failed to load agent campaigns:', err);
        setError(true);
      } finally {
        setIsLoading(false);
      }
  };

  useEffect(() => {
    loadAgentCampaigns();
  }, []);

  if (isLoading) {
    return <LoadingState minHeight="min-h-[300px]" />;
  }

  if (error) return <ErrorState onRetry={loadAgentCampaigns} />;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-sky-900 via-slate-900 to-slate-950 text-white rounded-2xl p-6 shadow-xl space-y-2">
        <Badge variant="blue" className="bg-sky-500/20 text-sky-200 border-sky-400/30">
          Field Agent Dashboard
        </Badge>
        <h1 className="text-2xl font-black tracking-tight">Assigned Survey Campaigns</h1>
        <p className="text-xs text-sky-200">
          Select an active campaign to conduct shopkeeper & clinic field surveys on mobile.
        </p>
      </div>

      <div className="space-y-4">
        <h2 className="text-md font-bold text-slate-900 flex items-center">
          <Target className="w-5 h-5 mr-1.5 text-sky-600" /> Active Assigned Campaigns ({campaigns.length})
        </h2>

        {campaigns.length === 0 ? (
          <Card className="text-center py-12">
            <ClipboardList className="w-12 h-12 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-600">No campaigns assigned yet</p>
            <p className="text-xs text-slate-400 mt-1">
              Contact your admin to assign field data campaigns to your account.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {campaigns.map((camp) => (
              <Card key={camp._id} className="space-y-4 border-l-4 border-l-sky-500 hover:shadow-md transition-shadow">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-lg">{camp.name}</h3>
                    <p className="text-xs text-slate-500 flex items-center mt-0.5">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-rose-500" /> {camp.targetLocation}
                    </p>
                  </div>
                  <Badge variant="blue">v{camp.surveyTemplateVersion} Template</Badge>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Campaign Target Progress</span>
                    <span>
                      {camp.totalCampaignResponses} / {camp.targetResponseCount} Responses
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full ${
                        camp.progressPercentage >= 100 ? 'bg-emerald-500' : 'bg-sky-500'
                      }`}
                      style={{ width: `${camp.progressPercentage}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>My Contributions: <strong>{camp.mySubmissionsCount}</strong></span>
                    <span>{camp.progressPercentage}% Overall Goal</span>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <Link href={`/agent/campaigns/${camp._id}/survey`}>
                    <Button variant="primary" size="md" className="w-full sm:w-auto">
                      Fill Out Field Survey <ArrowRight className="w-4 h-4 ml-1.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
