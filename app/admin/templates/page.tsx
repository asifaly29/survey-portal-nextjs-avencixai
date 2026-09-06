'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button, Badge, Modal, ErrorState, LoadingState } from '@/components/ui';
import { fetchJson } from '@/lib/client-fetch';
import { SurveyBuilder, SurveyTemplateData } from '@/components/survey/SurveyBuilder';
import { Plus, Layers, Lock, Eye, Copy, ArrowLeft, Trash2, AlertTriangle } from 'lucide-react';

export default function AdminTemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  // Delete modal state
  const [deletingTemplate, setDeletingTemplate] = useState<any | null>(null);
  const [confirmTitleInput, setConfirmTitleInput] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadTemplates = async () => {
    setIsLoading(true);
    setError(false);
    try {
      setTemplates(await fetchJson<any[]>('/api/templates'));
    } catch (err) {
      console.error('Failed to load templates:', err);
      setError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleSaveTemplate = async (data: Partial<SurveyTemplateData>) => {
    try {
      let res;
      if (data._id) {
        res = await fetch(`/api/templates/${data._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
      } else {
        res = await fetch('/api/templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
      }

      if (res.ok) {
        setIsEditing(false);
        setSelectedTemplate(null);
        await loadTemplates();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error || 'Failed to save template'}`);
      }
    } catch (error: any) {
      alert(`Save failed: ${error.message}`);
    }
  };

  const handleCloneTemplate = async (templateId: string) => {
    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clone', templateId }),
      });

      if (res.ok) {
        const data = await res.json();
        setSelectedTemplate(data.template);
        await loadTemplates();
      } else {
        const err = await res.json();
        alert(`Clone failed: ${err.error}`);
      }
    } catch (err: any) {
      alert(`Clone failed: ${err.message}`);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!deletingTemplate) return;
    if (confirmTitleInput.trim() !== deletingTemplate.title) return;

    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/templates/${deletingTemplate._id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (res.ok) {
        setDeletingTemplate(null);
        setConfirmTitleInput('');
        await loadTemplates();
      } else {
        setDeleteError(data.error || 'Failed to delete template');
      }
    } catch (err: any) {
      setDeleteError(err.message || 'Error occurred while deleting template');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading && templates.length === 0) {
    return <LoadingState minHeight="min-h-[400px]" />;
  }

  if (error) return <ErrorState onRetry={loadTemplates} />;

  if (isEditing) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIsEditing(false);
              setSelectedTemplate(null);
            }}
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Templates List
          </Button>
          <h1 className="text-xl font-bold text-slate-900">
            {selectedTemplate ? `Edit Template (v${selectedTemplate.version})` : 'Create New Survey Template'}
          </h1>
        </div>

        <SurveyBuilder
          initialData={selectedTemplate}
          onSave={handleSaveTemplate}
          onClone={handleCloneTemplate}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">CMS Survey Templates</h1>
          <p className="text-sm text-slate-500">
            Define dynamic survey question schemas, options, rating scales, file uploads, and conditional logic.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setSelectedTemplate(null);
            setIsEditing(true);
          }}
        >
          <Plus className="w-4 h-4 mr-1.5" /> Create New Template
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map((tmpl) => (
          <Card key={tmpl._id} className="space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">{tmpl.title}</h3>
                  <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[11px] font-semibold mt-1">
                    Category: {tmpl.category}
                  </span>
                </div>
                <Badge variant="blue">v{tmpl.version}</Badge>
              </div>

              <p className="text-xs text-slate-500 font-medium">
                {tmpl.questions?.length || 0} Dynamic Question(s) defined
              </p>

              {tmpl.isLocked ? (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs flex items-center">
                  <Lock className="w-4 h-4 mr-1.5 text-amber-600 flex-shrink-0" />
                  <span>Structure locked (Active campaigns/responses)</span>
                </div>
              ) : (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs">
                  <span>Editable draft structure</span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between space-x-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setSelectedTemplate(tmpl);
                  setIsEditing(true);
                }}
              >
                <Eye className="w-4 h-4 mr-1" /> View / Edit
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCloneTemplate(tmpl._id)}
                title="Clone into new version"
              >
                <Copy className="w-4 h-4 text-slate-500" />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDeletingTemplate(tmpl);
                  setConfirmTitleInput('');
                  setDeleteError(null);
                }}
                title="Delete template"
                className="text-rose-500 hover:text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Delete Confirmation Modal (Type-to-Confirm) */}
      <Modal
        isOpen={!!deletingTemplate}
        onClose={() => {
          setDeletingTemplate(null);
          setConfirmTitleInput('');
          setDeleteError(null);
        }}
        title="Confirm Template Deletion"
      >
        {deletingTemplate && (
          <div className="space-y-4">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Warning: Irreversible Action</strong>
                <p className="mt-0.5">
                  Deleting standard survey templates cannot be undone. Templates referenced by active campaigns cannot be deleted.
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-amber-900 text-xs font-medium">
                {deleteError}
              </div>
            )}

            <div>
              <p className="text-xs text-slate-700 mb-2">
                To confirm deletion of template <strong className="text-slate-900 font-mono">"{deletingTemplate.title}"</strong>, type the exact template title below:
              </p>
              <input
                type="text"
                value={confirmTitleInput}
                onChange={(e) => setConfirmTitleInput(e.target.value)}
                placeholder={deletingTemplate.title}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none font-mono"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDeletingTemplate(null);
                  setConfirmTitleInput('');
                  setDeleteError(null);
                }}
              >
                Cancel
              </Button>

              <button
                type="button"
                disabled={confirmTitleInput.trim() !== deletingTemplate.title || isDeleting}
                onClick={handleDeleteTemplate}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition-colors flex items-center"
              >
                {isDeleting ? 'Deleting...' : 'Delete Template'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
