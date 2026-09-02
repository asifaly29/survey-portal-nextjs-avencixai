'use client';

import React, { useEffect, useState } from 'react';
import { SurveyRenderer } from '@/components/survey/SurveyRenderer';
import { Button } from '@/components/ui';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function AgentSurveyExecutionPage({ params }: { params: { id: string } }) {
  const [campaign, setCampaign] = useState<any>(null);
  const [template, setTemplate] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadCampaignAndTemplate() {
      try {
        const cRes = await fetch('/api/agent/campaigns');
        if (cRes.ok) {
          const campaigns = await cRes.json();
          const found = campaigns.find((c: any) => c._id === params.id);
          if (found) {
            setCampaign(found);
            // Fetch exact template version
            const tRes = await fetch(`/api/templates/${found.surveyTemplateId._id || found.surveyTemplateId}`);
            if (tRes.ok) {
              const tData = await tRes.json();
              setTemplate(tData);
            }
          }
        }
      } catch (err) {
        // Error handling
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
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600"></div>
      </div>
    );
  }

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
