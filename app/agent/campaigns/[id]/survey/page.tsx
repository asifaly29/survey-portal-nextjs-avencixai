'use client';

import React, { useEffect, useState } from 'react';
import { SurveyRenderer } from '@/components/survey/SurveyRenderer';
import { Button, ErrorState, LoadingState } from '@/components/ui';
import { fetchJson } from '@/lib/client-fetch';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function AgentSurveyExecutionPage({ params }: { params: { id: string } }) {
  const [campaign, setCampaign] = useState<any>(null);
  const [template, setTemplate] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function loadCampaignAndTemplate() {
      try {
        const campaigns = await fetchJson<any[]>('/api/agent/campaigns');
        const found = campaigns.find((c: any) => c._id === params.id);
        if (found) {
          setCampaign(found);
          const templateId = found.surveyTemplateId._id || found.surveyTemplateId;
          setTemplate(await fetchJson<any>(`/api/templates/${templateId}`));
        }
      } catch (err) {
        console.error('Failed to load survey:', err);
        setError(true);
      } finally {
        setIsLoading(false);
      }
    }
    loadCampaignAndTemplate();
  }, [params.id]);

  const handleSubmitResponse = async (payload: any) => {
    const res = await fetch('/api/agent/submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignId: params.id,
        ...payload,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to submit response');
    }
  };

  if (isLoading) {
    return <LoadingState minHeight="min-h-[400px]" />;
  }

  if (error) return <ErrorState onRetry={() => window.location.reload()} />;

  if (!campaign || !template) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-slate-600 font-semibold">Survey Campaign or Template not found.</p>
        <Link href="/agent">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link href="/agent" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
      </Link>

      <SurveyRenderer
        template={template}
        campaign={campaign}
        onSubmit={handleSubmitResponse}
      />
    </div>
  );
}
