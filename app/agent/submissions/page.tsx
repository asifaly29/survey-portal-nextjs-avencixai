'use client';

import React, { useEffect, useState } from 'react';
import { Card, Badge } from '@/components/ui';
import { History, MapPin, CheckCircle, Clock, ExternalLink } from 'lucide-react';

export default function AgentSubmissionsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSubmissions() {
      try {
        const res = await fetch('/api/agent/submissions');
        if (res.ok) {
          const data = await res.json();
          setSubmissions(data);
        }
      } catch (err) {
        // Error handling
      } finally {
        setIsLoading(false);
      }
    }
    loadSubmissions();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-sky-600"></div>
      </div>
    );
  }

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
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {sub.campaignId?.name || 'Survey Campaign'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Template: {sub.surveyTemplateId?.title || 'Survey'} (v{sub.surveyTemplateVersion})
                  </p>
                </div>
                <Badge variant="green" className="flex items-center">
                  <CheckCircle className="w-3 h-3 mr-1" /> {sub.syncStatus}
                </Badge>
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
                    GPS ({sub.location.lat}, {sub.location.lng}) <ExternalLink className="w-3 h-3 ml-1" />
                  </a>
                )}
              </div>

              {/* Answers preview */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs space-y-1.5">
                <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  Recorded Answers:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                  {Object.entries(sub.answers || {}).map(([key, val]) => (
                    <div key={key} className="truncate">
                      <span className="font-medium text-slate-800">{key}: </span>
                      <span>
                        {typeof val === 'string' && val.startsWith('http') ? (
                          <a
                            href={val}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sky-600 underline font-semibold"
                          >
                            Cloudinary Attachment
                          </a>
                        ) : Array.isArray(val) ? (
                          val.join(', ')
                        ) : (
                          String(val)
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
