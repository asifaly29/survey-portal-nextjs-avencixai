'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button, ErrorState, LoadingState } from '@/components/ui';
import { fetchJson } from '@/lib/client-fetch';
import { MapPin, Clock, Download, ExternalLink, X, ChevronLeft } from 'lucide-react';

interface SurveyDetailViewProps {
  responseId: string;
  onClose?: () => void;
  showBackButton?: boolean;
}

interface ResponseData {
  _id: string;
  surveyTemplateId: { _id: string; title: string; questions: any[] };
  surveyTemplateVersion: number;
  campaignId: { _id: string; name: string };
  submittedBy: { _id: string; name: string; email: string };
  submittedAt: string;
  location?: { lat: number; lng: number };
  answers: Record<string, any>;
  attachments: Array<{ questionId: string; cloudinaryUrl: string; resourceType: 'image' | 'raw' }>;
  syncStatus: 'synced' | 'pending';
}

export const SurveyDetailView: React.FC<SurveyDetailViewProps> = ({
  responseId,
  onClose,
  showBackButton = false,
}) => {
  const [response, setResponse] = useState<ResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function loadResponse() {
      setIsLoading(true);
      setError(false);
      try {
        setResponse(await fetchJson<ResponseData>(`/api/survey-responses/${responseId}`));
      } catch (err) {
        console.error('Failed to load response:', err);
        setError(true);
      } finally {
        setIsLoading(false);
      }
    }
    loadResponse();
  }, [responseId]);

  if (isLoading) {
    return (
      <LoadingState />
    );
  }

  if (error) {
    return <ErrorState onRetry={() => window.location.reload()} />;
  }

  if (!response) {
    return (
      <Card className="text-center py-12">
        <p className="text-slate-500 text-sm">Response not found</p>
      </Card>
    );
  }

  // Create a map of question IDs to question objects for easy lookup
  const questionMap = new Map(
    response.surveyTemplateId.questions.map((q) => [q.id, q])
  );

  // Get attachment lookup map
  const attachmentMap = new Map(
    response.attachments.map((a) => [a.questionId, a])
  );

  // Render based on question type
  const renderAnswerValue = (questionId: string, value: any) => {
    const question = questionMap.get(questionId);
    const attachment = attachmentMap.get(questionId);

    if (attachment) {
      if (attachment.resourceType === 'image') {
        return (
          <div
            className="inline-block cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => setLightboxImage(attachment.cloudinaryUrl)}
          >
            <img
              src={attachment.cloudinaryUrl}
              alt="Answer attachment"
              className="h-24 w-24 object-cover rounded-lg border border-slate-200 shadow-sm"
            />
          </div>
        );
      } else {
        const fileName = attachment.cloudinaryUrl.split('/').pop() || 'document';
        return (
          <a
            href={attachment.cloudinaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-3 py-2 bg-slate-100 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5 mr-2 text-sky-600" />
            {fileName.slice(0, 30)}...
          </a>
        );
      }
    }

    // Handle standard values
    if (Array.isArray(value)) {
      return <span>{value.join(', ')}</span>;
    }

    if (typeof value === 'boolean') {
      return <span className={value ? 'text-emerald-600 font-medium' : 'text-slate-500'}>
        {value ? 'Yes' : 'No'}
      </span>;
    }

    if (typeof value === 'number') {
      return <span>{question?.type === 'rating' ? `${value} / 5` : value}</span>;
    }

    return <span>{String(value)}</span>;
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div className="space-y-1">
            {showBackButton && onClose && (
              <button
                onClick={onClose}
                className="inline-flex items-center text-xs font-semibold text-sky-600 hover:text-sky-700 mb-2"
              >
                <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Back
              </button>
            )}
            <h2 className="text-2xl font-black text-slate-900">
              {response.campaignId.name}
            </h2>
            <p className="text-xs text-slate-500">
              Survey: {response.surveyTemplateId.title} (v{response.surveyTemplateVersion})
            </p>
          </div>
          {onClose && !showBackButton && (
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Submitted By
            </p>
            <p className="text-sm font-medium text-slate-900">
              {response.submittedBy.name}
            </p>
            <p className="text-xs text-slate-500">{response.submittedBy.email}</p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Submission Date & Time
            </p>
            <div className="flex items-center text-sm text-slate-900 font-medium">
              <Clock className="w-4 h-4 mr-2 text-slate-400" />
              {new Date(response.submittedAt).toLocaleString()}
            </div>
          </div>

          {response.location && response.location.lat && (
            <div className="sm:col-span-2 space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                GPS Location
              </p>
              <a
                href={`https://www.google.com/maps?q=${response.location.lat},${response.location.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-sm font-medium text-sky-600 hover:text-sky-700"
              >
                <MapPin className="w-4 h-4 mr-2 text-rose-500" />
                {response.location.lat.toFixed(4)}, {response.location.lng.toFixed(4)}
                <ExternalLink className="w-3.5 h-3.5 ml-1" />
              </a>
            </div>
          )}
        </div>

        {/* Answers */}
        <div className="space-y-3">
          <h3 className="font-bold text-slate-900 uppercase tracking-wider text-xs">
            Recorded Answers
          </h3>
          <div className="space-y-3">
            {response.surveyTemplateId.questions.map((question) => {
              const answer = response.answers[question.id];
              const hasAnswer = answer !== undefined && answer !== null && answer !== '';

              return (
                <Card key={question.id} className="p-4 bg-slate-50 border-l-4 border-l-sky-500">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    {question.label}
                  </p>
                  <div className="text-sm text-slate-900 font-medium">
                    {hasAnswer ? (
                      renderAnswerValue(question.id, answer)
                    ) : (
                      <span className="text-slate-400 italic">Not answered</span>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Sync Status */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Sync Status:{' '}
            <span
              className={`font-bold ${
                response.syncStatus === 'synced' ? 'text-emerald-600' : 'text-amber-600'
              }`}
            >
              {response.syncStatus}
            </span>
          </p>
          {onClose && (
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>

      {/* Lightbox for images */}
      {lightboxImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-2xl max-h-[90vh]">
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 -right-10 p-2 text-white hover:bg-black hover:bg-opacity-50 rounded-lg"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={lightboxImage}
              alt="Full size"
              className="max-w-2xl max-h-[90vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </>
  );
};

export default SurveyDetailView;
