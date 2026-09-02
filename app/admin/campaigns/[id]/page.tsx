'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, Button, Badge } from '@/components/ui';
import { SurveyDetailView } from '@/components/survey/SurveyDetailView';
import { ChevronLeft, Clock, User, CheckCircle, AlertCircle } from 'lucide-react';

export default function AdminCampaignDetailPage() {
  const params = useParams();
  const router = useRouter();
  const campaignId = params.id as string;

  const [campaign, setCampaign] = useState<any>(null);
  const [responses, setResponses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedResponseId, setSelectedResponseId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        // Fetch campaign details
        const campaignRes = await fetch(`/api/admin/campaigns`);
        if (campaignRes.ok) {
          const campaigns = await campaignRes.json();
          const campaign = campaigns.find((c: any) => c._id === campaignId);
          setCampaign(campaign);
        }

        // Fetch responses
        const responsesRes = await fetch(`/api/admin/campaigns/${campaignId}/responses`);
        if (responsesRes.ok) {
          const data = await responsesRes.json();
          setResponses(data);
        }
      } catch (err) {
        console.error('Error loading campaign data:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [campaignId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <Card className="text-center py-12">
        <p className="text-slate-500 text-sm">Campaign not found</p>
      </Card>
    );
  }

  if (selectedResponseId) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setSelectedResponseId(null)}
          className="inline-flex items-center text-sm font-semibold text-sky-600 hover:text-sky-700 mb-4"
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Back to Submissions
        </button>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <SurveyDetailView
            responseId={selectedResponseId}
            onClose={() => setSelectedResponseId(null)}
            showBackButton={false}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3 border-b border-slate-200 pb-4">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center text-sm font-semibold text-sky-600 hover:text-sky-700"
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Back to Campaigns
        </button>
        <div>
          <h1 className="text-2xl font-black text-slate-900 mb-1">{campaign.name}</h1>
          <p className="text-sm text-slate-500">
            Survey: {campaign.surveyTemplateId?.title || 'Template'} (v{campaign.surveyTemplateVersion})
          </p>
        </div>
      </div>

      {/* Campaign Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Submissions
          </p>
          <p className="text-3xl font-black text-sky-600">{responses.length}</p>
        </Card>
        <Card className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Target Response Count
          </p>
          <p className="text-3xl font-black text-slate-900">{campaign.targetResponseCount}</p>
        </Card>
        <Card className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Progress
          </p>
          <p className="text-3xl font-black text-emerald-600">
            {Math.round((responses.length / campaign.targetResponseCount) * 100)}%
          </p>
        </Card>
        <Card className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Campaign Status
          </p>
          <Badge
            variant={campaign.status === 'active' ? 'green' : campaign.status === 'paused' ? 'amber' : 'gray'}
          >
            {campaign.status.toUpperCase()}
          </Badge>
        </Card>
      </div>

      {/* Submissions List */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4">Survey Responses</h2>
        <div className="space-y-3">
          {responses.length === 0 ? (
            <Card className="text-center py-12">
              <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No responses submitted yet for this campaign.</p>
            </Card>
          ) : (
            responses.map((response) => (
              <Card
                key={response._id}
                className="flex items-start justify-between cursor-pointer hover:border-sky-300 transition-colors"
                onClick={() => setSelectedResponseId(response._id)}
              >
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-900 flex items-center">
                      <User className="w-4 h-4 mr-2 text-sky-600" />
                      {response.submittedBy?.name || 'Unknown Agent'}
                    </p>
                    <Badge
                      variant={response.syncStatus === 'synced' ? 'green' : 'amber'}
                      className="flex items-center"
                    >
                      {response.syncStatus === 'synced' ? (
                        <>
                          <CheckCircle className="w-3 h-3 mr-1" /> Synced
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3 mr-1" /> Pending
                        </>
                      )}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                    {new Date(response.submittedAt).toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-600">
                    <span className="font-medium">{response.submittedBy?.email || '-'}</span>
                  </p>
                </div>
                <div className="ml-4">
                  <Button size="sm" variant="outline" className="flex-shrink-0">
                    View Details
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
