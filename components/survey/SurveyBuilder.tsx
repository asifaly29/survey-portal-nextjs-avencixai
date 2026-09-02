'use client';

import React, { useState } from 'react';
import { Button, Card, Badge } from '@/components/ui';
import { Plus, Trash2, ArrowUp, ArrowDown, Lock, Copy, Save, AlertCircle } from 'lucide-react';

export type QuestionType =
  | 'text'
  | 'number'
  | 'single_choice'
  | 'multi_choice'
  | 'rating'
  | 'photo'
  | 'document'
  | 'date';

export interface QuestionItem {
  id: string;
  label: string;
  type: QuestionType;
  required: boolean;
  options?: string[];
  conditionalOn?: {
    questionId: string;
    equals: string;
  };
}

export interface SurveyTemplateData {
  _id?: string;
  title: string;
  category: string;
  version: number;
  status: 'draft' | 'active' | 'archived';
  questions: QuestionItem[];
  isLocked?: boolean;
  lockReason?: string;
}

interface SurveyBuilderProps {
  initialData?: SurveyTemplateData;
  onSave: (data: Partial<SurveyTemplateData>) => Promise<void>;
  onClone?: (templateId: string) => Promise<void>;
}

const CATEGORY_OPTIONS = [
  'Mobile Phone Shops',
  'Laptop Shops',
  'Cars Showroom',
  'Dental Clinics',
  'Doctor Clinics',
  'Indoor Sports Ground',
  'Schools-LMS',
  'Hotels Mangement',
  'Restaurants',
  'Gyms',
  'Beauty Salons',
  'Fashion & Dressing',
  'Custom Category',
];

export const SurveyBuilder: React.FC<SurveyBuilderProps> = ({
  initialData,
  onSave,
  onClone,
}) => {
  const [title, setTitle] = useState(initialData?.title || '');
  const [category, setCategory] = useState(initialData?.category || 'Mobile Phone Shops');
  const [questions, setQuestions] = useState<QuestionItem[]>(initialData?.questions || []);
  const [isSaving, setIsSaving] = useState(false);
  const [isCloning, setIsCloning] = useState(false);

  const isLocked = initialData?.isLocked || false;

  const addQuestion = () => {
    if (isLocked) return;
    const newId = `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    setQuestions([
      ...questions,
      {
        id: newId,
        label: '',
        type: 'text',
        required: false,
        options: ['Option 1', 'Option 2'],
      },
    ]);
  };

  const updateQuestion = (index: number, updated: Partial<QuestionItem>) => {
    if (isLocked) return;
    const list = [...questions];
    list[index] = { ...list[index], ...updated };
    setQuestions(list);
  };

  const removeQuestion = (index: number) => {
    if (isLocked) return;
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const moveQuestion = (index: number, direction: 'up' | 'down') => {
    if (isLocked) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    const list = [...questions];
    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);
    setQuestions(list);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Please enter a survey template title.');
      return;
    }
    if (questions.length === 0) {
      alert('Please add at least one question.');
      return;
    }
    for (const q of questions) {
      if (!q.label.trim()) {
        alert('All questions must have a valid label.');
        return;
      }
    }

    setIsSaving(true);
    try {
      await onSave({
        _id: initialData?._id,
        title,
        category,
        questions,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleClone = async () => {
    if (!initialData?._id || !onClone) return;
    setIsCloning(true);
    try {
      await onClone(initialData._id);
    } finally {
      setIsCloning(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl mx-auto">
      {isLocked && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3 text-amber-800">
            <Lock className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-sm">Template Structure Locked</p>
              <p className="text-xs text-amber-700 mt-0.5">
                {initialData?.lockReason ||
                  'This survey template is linked to campaigns or responses. Question structure is locked to protect historical data integrity.'}
              </p>
            </div>
          </div>
          {onClone && initialData?._id && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClone}
              isLoading={isCloning}
              className="bg-white hover:bg-amber-100 text-amber-900 border-amber-300 whitespace-nowrap"
            >
              <Copy className="w-4 h-4 mr-1.5" />
              Clone to New Version (v{(initialData.version || 1) + 1})
            </Button>
          )}
        </div>
      )}

      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-bold text-slate-900">Survey Metadata</h2>
          {initialData?.version && (
            <Badge variant="blue">Version {initialData.version}</Badge>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Survey Title *
            </label>
            <input
              type="text"
              disabled={isLocked}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Mobile Shopkeeper Audit"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none disabled:bg-slate-100"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category Tag *
            </label>
            <select
              disabled={isLocked}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none disabled:bg-slate-100"
              required
            >
              <option value="">Select a category...</option>
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-md font-bold text-slate-900">
            Questions ({questions.length})
          </h3>
          {!isLocked && (
            <Button type="button" variant="outline" size="sm" onClick={addQuestion}>
              <Plus className="w-4 h-4 mr-1" /> Add Question
            </Button>
          )}
        </div>

        {questions.length === 0 && (
          <Card className="text-center py-12 border-dashed border-2 border-slate-200">
            <AlertCircle className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-slate-500 text-sm font-medium">
              No questions added yet to this survey template.
            </p>
            {!isLocked && (
              <Button type="button" variant="primary" size="sm" onClick={addQuestion} className="mt-3">
                <Plus className="w-4 h-4 mr-1" /> Add First Question
              </Button>
            )}
          </Card>
        )}

        {questions.map((q, idx) => (
          <Card key={q.id || idx} className="relative space-y-4 border-l-4 border-l-sky-500">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Question {idx + 1}
              </span>
              {!isLocked && (
                <div className="flex items-center space-x-1">
                  <button
                    type="button"
                    onClick={() => moveQuestion(idx, 'up')}
                    disabled={idx === 0}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveQuestion(idx, 'down')}
                    disabled={idx === questions.length - 1}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeQuestion(idx)}
                    className="p-1 text-rose-500 hover:text-rose-700 ml-2"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Question Label / Prompt *
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={q.label}
                  onChange={(e) => updateQuestion(idx, { label: e.target.value })}
                  placeholder="e.g. What is the shop name?"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none disabled:bg-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Input Type *
                </label>
                <select
                  disabled={isLocked}
                  value={q.type}
                  onChange={(e) => updateQuestion(idx, { type: e.target.value as QuestionType })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none disabled:bg-slate-100"
                >
                  <option value="text">Text Input</option>
                  <option value="number">Number</option>
                  <option value="single_choice">Single Choice (Radio)</option>
                  <option value="multi_choice">Multiple Choice (Checkboxes)</option>
                  <option value="rating">Rating (1 to 5 Stars)</option>
                  <option value="photo">Photo Upload (Cloudinary Image)</option>
                  <option value="document">Document Upload (Cloudinary PDF/Doc)</option>
                  <option value="date">Date Picker</option>
                </select>
              </div>
            </div>

            {/* Options for Choice Types */}
            {(q.type === 'single_choice' || q.type === 'multi_choice') && (
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Choice Options (comma separated or enter individually)
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={(q.options || []).join(', ')}
                  onChange={(e) =>
                    updateQuestion(idx, {
                      options: e.target.value.split(',').map((opt) => opt.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Option 1, Option 2, Option 3"
                  className="w-full px-3.5 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none disabled:bg-slate-100"
                />
                <p className="text-[11px] text-slate-500">Separate multiple options with commas.</p>
              </div>
            )}

            {/* Conditional Logic Branching */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id={`req_${q.id}`}
                  disabled={isLocked}
                  checked={q.required}
                  onChange={(e) => updateQuestion(idx, { required: e.target.checked })}
                  className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500"
                />
                <label htmlFor={`req_${q.id}`} className="text-xs font-semibold text-slate-700">
                  Required Question
                </label>
              </div>

              {idx > 0 && (
                <div className="md:col-span-2 flex items-center space-x-2">
                  <span className="text-xs font-semibold text-slate-500">Conditional Display:</span>
                  <select
                    disabled={isLocked}
                    value={q.conditionalOn?.questionId || ''}
                    onChange={(e) => {
                      const qId = e.target.value;
                      if (!qId) {
                        updateQuestion(idx, { conditionalOn: undefined });
                      } else {
                        updateQuestion(idx, {
                          conditionalOn: { questionId: qId, equals: q.conditionalOn?.equals || '' },
                        });
                      }
                    }}
                    className="text-xs px-2 py-1 border border-slate-300 rounded focus:ring-sky-500"
                  >
                    <option value="">Always Visible</option>
                    {questions.slice(0, idx).map((prevQ) => (
                      <option key={prevQ.id} value={prevQ.id}>
                        Only if Question {questions.findIndex((x) => x.id === prevQ.id) + 1}
                      </option>
                    ))}
                  </select>

                  {q.conditionalOn?.questionId && (
                    <input
                      type="text"
                      disabled={isLocked}
                      value={q.conditionalOn.equals || ''}
                      onChange={(e) =>
                        updateQuestion(idx, {
                          conditionalOn: {
                            questionId: q.conditionalOn!.questionId,
                            equals: e.target.value,
                          },
                        })
                      }
                      placeholder="Equals value..."
                      className="text-xs px-2 py-1 border border-slate-300 rounded w-32 focus:ring-sky-500"
                    />
                  )}
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      {!isLocked && (
        <div className="flex justify-end pt-4">
          <Button type="submit" variant="primary" size="lg" isLoading={isSaving}>
            <Save className="w-5 h-5 mr-2" /> Save Survey Template
          </Button>
        </div>
      )}
    </form>
  );
};
