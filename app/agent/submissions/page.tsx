'use client';

import React, { useEffect, useState } from 'react';
import { Card, Badge, Button, Modal, ErrorState, LoadingState } from '@/components/ui';
import { fetchJson } from '@/lib/client-fetch';
import { History, MapPin, CheckCircle, Clock, ExternalLink, Eye } from 'lucide-react';
import { SurveyDetailView } from '@/components/survey/SurveyDetailView';

export default function AgentSubmissionsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedResponseId, setSelectedResponseId] = useState<string | null>(null);

  const loadSubmissions = async () => {
    setIsLoading(true);
    setError(false);
      try {
        setSubmissions(await fetchJson<any[]>('/api/agent/submissions'));
      } catch (err) {
        console.error('Failed to load submissions:', err);
        setError(true);
      } finally {
        setIsLoading(false);
      }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  if (isLoading) {
    return <LoadingState minHeight="min-h-[400px]" />;
  }

  if (error) return <ErrorState onRetry={loadSubmissions} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center">
          <History className="w-6 h-6 mr-2 text-sky-600" /> My Submission History
        </h1>
        <p className="text-xs text-slate-500">
          Track all field data collection responses submitted under your account.
        </p>
      </div>

      <div className="space-y-4">
        {submissions.length === 0 ? (
          <Card className="text-center py-12 text-slate-400 text-sm">
            No survey submissions recorded yet. Fill out your first campaign survey!
          </Card>
        ) : (
          submissions.map((sub) => (
            <Card key={sub._id} className="space-y-3 border-l-4 border-l-emerald-500">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {sub.campaignId?.name || 'Survey Campaign'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Template: {sub.surveyTemplateId?.title || 'Survey'} (v{sub.surveyTemplateVersion})
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="green" className="flex items-center">
                    <CheckCircle className="w-3 h-3 mr-1" /> {sub.syncStatus}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center text-xs text-slate-500 space-x-4">
                <span className="flex items-center">
                  <Clock className="w-3.5 h-3.5 mr-1 text-slate-400" />
                  {new Date(sub.submittedAt).toLocaleString()}
                </span>
                {sub.location && sub.location.lat && (
                  <a
                    href={`https://www.google.com/maps?q=${sub.location.lat},${sub.location.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center text-sky-600 font-semibold hover:underline"
                  >
                    <MapPin className="w-3.5 h-3.5 mr-1 text-rose-500" />
                    GPS ({sub.location.lat.toFixed(4)}, {sub.location.lng.toFixed(4)})
                    <ExternalLink className="w-3 h-3 ml-1" />
                  </a>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedResponseId(sub._id)}
                  className="flex items-center"
                >
                  <Eye className="w-4 h-4 mr-1.5" /> View Full Details
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Detail Modal */}
      {selectedResponseId && (
        <Modal isOpen={true} onClose={() => setSelectedResponseId(null)} title="Survey Response Details">
          <div className="max-h-[calc(90vh-120px)] overflow-y-auto">
            <SurveyDetailView
              responseId={selectedResponseId}
              onClose={() => setSelectedResponseId(null)}
              showBackButton={false}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
