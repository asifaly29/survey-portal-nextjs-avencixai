'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button, Badge, Modal, ErrorState, LoadingState } from '@/components/ui';
import { fetchJson } from '@/lib/client-fetch';
import { Eye, Layers, Lock, FileText, CheckCircle2 } from 'lucide-react';

export default function AgentTemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadTemplates = async () => {
    setIsLoading(true);
    setError(false);
    try {
      setTemplates(await fetchJson<any[]>('/api/templates'));
    } catch (err) {
      console.error('Failed to load agent templates:', err);
      setError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleViewTemplate = (tmpl: any) => {
    setSelectedTemplate(tmpl);
    setIsModalOpen(true);
  };

  if (isLoading && templates.length === 0) {
    return <LoadingState minHeight="min-h-[400px]" />;
  }

  if (error) return <ErrorState onRetry={loadTemplates} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Assigned Templates</h1>
          <p className="text-xs text-slate-500">
            Read-only preview of survey question schemas for campaigns assigned to you.
          </p>
        </div>
      </div>

      {templates.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <Layers className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">No Assigned Templates Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You currently have no active campaign assignments or template grants. Once assigned to a campaign, its survey template will appear here.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tmpl) => (
            <Card key={tmpl._id} className="space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{tmpl.title}</h3>
                    <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[11px] font-semibold mt-1">
                      Category: {tmpl.category}
                    </span>
                  </div>
                  <Badge variant="blue">v{tmpl.version}</Badge>
                </div>

                <p className="text-xs text-slate-500 font-medium">
                  {tmpl.questions?.length || 0} Dynamic Question(s) defined
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => handleViewTemplate(tmpl)}
                >
                  <Eye className="w-3.5 h-3.5 mr-1.5" /> View Template Schema
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Read-only Template Preview Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTemplate(null);
        }}
        title={selectedTemplate ? `Template Preview: ${selectedTemplate.title} (v${selectedTemplate.version})` : 'Template Details'}
      >
        {selectedTemplate && (
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-100">
              <span className="font-semibold text-slate-500">Category: <strong className="text-slate-800">{selectedTemplate.category}</strong></span>
              <span className="font-semibold text-slate-500">Total Questions: <strong className="text-slate-800">{selectedTemplate.questions?.length || 0}</strong></span>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Dynamic Questions Checklist</h4>
              {selectedTemplate.questions?.map((q: any, idx: number) => (
                <div key={q.id || idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                  <div className="flex items-start justify-between">
                    <span className="font-bold text-slate-900">
                      {idx + 1}. {q.label}
                      {q.required && <span className="text-rose-500 ml-1">*</span>}
                    </span>
                    <Badge variant="gray">{q.type}</Badge>
                  </div>
                  {q.options && q.options.length > 0 && (
                    <div className="pt-1 text-[11px] text-slate-600">
                      <span className="font-semibold">Options:</span> {q.options.join(', ')}
                    </div>
                  )}
                  {q.conditionalOn && (
                    <div className="text-[10px] text-sky-600 italic">
                      Conditional on Question '{q.conditionalOn.questionId}' = '{q.conditionalOn.equals}'
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                Close Preview
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
