'use client';

import React, { useState, useEffect } from 'react';
import { Button, Card, Badge } from '@/components/ui';
import { MapPin, Upload, Camera, FileText, Star, CheckCircle, Wifi, WifiOff, Send } from 'lucide-react';

export interface QuestionItem {
  id: string;
  label: string;
  type: string;
  required: boolean;
  options?: string[];
  conditionalOn?: {
    questionId: string;
    equals: any;
  };
}

export interface SurveyTemplate {
  _id: string;
  title: string;
  category: string;
  version: number;
  questions: QuestionItem[];
}

export interface CampaignData {
  _id: string;
  name: string;
  targetLocation: string;
}

interface SurveyRendererProps {
  template: SurveyTemplate;
  campaign: CampaignData;
  onSubmit: (data: {
    answers: Record<string, any>;
    location?: { lat: number; lng: number };
    attachments: Array<{ questionId: string; cloudinaryUrl: string; resourceType: 'image' | 'raw' }>;
  }) => Promise<void>;
}

export const SurveyRenderer: React.FC<SurveyRendererProps> = ({
  template,
  campaign,
  onSubmit,
}) => {
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [attachments, setAttachments] = useState<
    Array<{ questionId: string; cloudinaryUrl: string; resourceType: 'image' | 'raw' }>
  >([]);
  const [location, setLocation] = useState<{ lat: number; lng: number } | undefined>(undefined);
  const [isGettingGps, setIsGettingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [uploadingQuestions, setUploadingQuestions] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittedSuccess, setIsSubmittedSuccess] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [pendingQueueCount, setPendingQueueCount] = useState(0);

  useEffect(() => {
    // Check local storage for queued responses
    const queueKey = `pending_responses_${campaign._id}`;
    const queued = JSON.parse(localStorage.getItem(queueKey) || '[]');
    setPendingQueueCount(queued.length);

    const handleOnline = () => setIsOfflineMode(!navigator.onLine);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOnline);
    };
  }, [campaign._id]);

  const handleInputChange = (questionId: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleMultiChoiceToggle = (questionId: string, option: string) => {
    const currentList: string[] = answers[questionId] || [];
    if (currentList.includes(option)) {
      setAnswers((prev) => ({
        ...prev,
        [questionId]: currentList.filter((item) => item !== option),
      }));
    } else {
      setAnswers((prev) => ({
        ...prev,
        [questionId]: [...currentList, option],
      }));
    }
  };

  const getGpsLocation = (questionId?: string) => {
    if (!navigator.geolocation) {
      setGpsError('This browser does not support GPS location.');
      return;
    }

    if (!window.isSecureContext) {
      setGpsError('GPS requires a secure connection (HTTPS). Open this survey using its HTTPS address.');
      return;
    }

    setIsGettingGps(true);
    setGpsError(null);

    const savePosition = (position: GeolocationPosition) => {
      const coords = {
        lat: parseFloat(position.coords.latitude.toFixed(6)),
        lng: parseFloat(position.coords.longitude.toFixed(6)),
      };
      setLocation(coords);
      if (questionId) {
        setAnswers((prev) => ({
          ...prev,
          [questionId]: `${coords.lat}, ${coords.lng}`,
        }));
      }
      setIsGettingGps(false);
    };

    const showGpsError = (error: GeolocationPositionError) => {
      setIsGettingGps(false);
      if (error.code === error.PERMISSION_DENIED) {
        setGpsError('Location permission is blocked. Allow location access for this site in Chrome settings, then try again.');
      } else if (error.code === error.TIMEOUT) {
        setGpsError('Could not get a GPS fix. Turn on Android Location, move outdoors, and try again.');
      } else {
        setGpsError('Unable to capture your location. Check Android Location is turned on and try again.');
      }
    };

    const requestLocation = (enableHighAccuracy: boolean, onError?: (error: GeolocationPositionError) => void) => {
      navigator.geolocation.getCurrentPosition(savePosition, onError || showGpsError, {
        enableHighAccuracy,
        timeout: enableHighAccuracy ? 15000 : 30000,
        maximumAge: enableHighAccuracy ? 0 : 60000,
      });
    };

    requestLocation(true, (error) => {
      if (error.code === error.TIMEOUT || error.code === error.POSITION_UNAVAILABLE) {
        requestLocation(false);
      } else {
        showGpsError(error);
      }
    });
  };

  const handleFileUpload = async (
    questionId: string,
    file: File,
    resourceType: 'image' | 'raw'
  ) => {
    setUploadingQuestions((prev) => ({ ...prev, [questionId]: true }));

    try {
      // Step 1: Fetch upload signature from API
      const sigRes = await fetch('/api/cloudinary/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder: `survey_${campaign._id}`, resourceType }),
      });

      if (!sigRes.ok) {
        throw new Error('Failed to obtain Cloudinary upload signature');
      }

      const sigData = await sigRes.json();

      // Step 2: Directly upload file bytes client -> Cloudinary
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sigData.apiKey);
      formData.append('timestamp', sigData.timestamp);
      formData.append('signature', sigData.signature);
      formData.append('folder', sigData.folder);

      const cloudUploadRes = await fetch(sigData.uploadUrl, {
        method: 'POST',
        body: formData,
      });

      if (!cloudUploadRes.ok) {
        const errText = await cloudUploadRes.text();
        throw new Error(`Cloudinary upload failed: ${errText}`);
      }

      const cloudData = await cloudUploadRes.json();
      const secureUrl = cloudData.secure_url;

      // Update answer and attachments
      setAnswers((prev) => ({ ...prev, [questionId]: secureUrl }));
      setAttachments((prev) => [
        ...prev.filter((a) => a.questionId !== questionId),
        { questionId, cloudinaryUrl: secureUrl, resourceType },
      ]);
    } catch (error: any) {
      alert(`File upload error: ${error.message || 'Unknown error'}`);
    } finally {
      setUploadingQuestions((prev) => ({ ...prev, [questionId]: false }));
    }
  };

  // Branching / Conditional logic evaluator
  const isQuestionVisible = (q: QuestionItem): boolean => {
    if (!q.conditionalOn || !q.conditionalOn.questionId) {
      return true;
    }
    const parentAnswer = answers[q.conditionalOn.questionId];
    if (parentAnswer === undefined || parentAnswer === null) {
      return false;
    }
    if (Array.isArray(parentAnswer)) {
      return parentAnswer.includes(q.conditionalOn.equals);
    }
    return String(parentAnswer).trim().toLowerCase() === String(q.conditionalOn.equals).trim().toLowerCase();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required visible questions
    for (const q of template.questions) {
      if (isQuestionVisible(q) && q.required) {
        const val = answers[q.id];
        if (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)) {
          alert(`Please answer the required question: "${q.label}"`);
          return;
        }
      }
    }

    setIsSubmitting(true);

    const payload = {
      answers,
      location,
      attachments,
    };

    // Offline Resilience queue check
    if (!navigator.onLine || isOfflineMode) {
      const queueKey = `pending_responses_${campaign._id}`;
      const queued = JSON.parse(localStorage.getItem(queueKey) || '[]');
      queued.push({ ...payload, submittedAt: new Date().toISOString() });
      localStorage.setItem(queueKey, JSON.stringify(queued));
      setPendingQueueCount(queued.length);
      setIsSubmittedSuccess(true);
      setIsSubmitting(false);
      return;
    }

    try {
      await onSubmit(payload);
      setIsSubmittedSuccess(true);
    } catch (error: any) {
      // Fallback: save to offline queue if server request fails
      const queueKey = `pending_responses_${campaign._id}`;
      const queued = JSON.parse(localStorage.getItem(queueKey) || '[]');
      queued.push({ ...payload, submittedAt: new Date().toISOString() });
      localStorage.setItem(queueKey, JSON.stringify(queued));
      setPendingQueueCount(queued.length);
      setIsSubmittedSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const syncPendingQueue = async () => {
    const queueKey = `pending_responses_${campaign._id}`;
    const queued: any[] = JSON.parse(localStorage.getItem(queueKey) || '[]');
    if (queued.length === 0) return;

    setIsSubmitting(true);
    let syncedCount = 0;
    const remaining: any[] = [];

    for (const item of queued) {
      try {
        await onSubmit(item);
        syncedCount++;
      } catch (err) {
        remaining.push(item);
      }
    }

    localStorage.setItem(queueKey, JSON.stringify(remaining));
    setPendingQueueCount(remaining.length);
    setIsSubmitting(false);
    alert(`Successfully synced ${syncedCount} queued submission(s)!`);
  };

  if (isSubmittedSuccess) {
    return (
      <Card className="text-center py-12 max-w-lg mx-auto space-y-4">
        <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto animate-bounce" />
        <h2 className="text-2xl font-bold text-slate-900">Response Submitted!</h2>
        <p className="text-slate-600 text-sm">
          Thank you. Your field data response for campaign{' '}
          <span className="font-semibold text-slate-900">{campaign.name}</span> has been safely recorded.
        </p>
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setAnswers({});
              setAttachments([]);
              setLocation(undefined);
              setIsSubmittedSuccess(false);
            }}
          >
            Submit Another Response
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl mx-auto pb-12">
      {/* Campaign Header & Network Bar */}
      <Card className="bg-gradient-to-r from-sky-900 to-slate-900 text-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <Badge variant="blue" className="bg-sky-500/20 text-sky-200 border-sky-400/30">
            Campaign Survey
          </Badge>
          <div className="flex items-center space-x-2 text-xs">
            {!navigator.onLine || isOfflineMode ? (
              <span className="flex items-center text-amber-300">
                <WifiOff className="w-3.5 h-3.5 mr-1" /> Offline Queue Mode
              </span>
            ) : (
              <span className="flex items-center text-emerald-300">
                <Wifi className="w-3.5 h-3.5 mr-1" /> Online
              </span>
            )}
          </div>
        </div>
        <h1 className="text-xl font-extrabold">{campaign.name}</h1>
        <div className="flex items-center text-xs text-sky-200 space-x-4">
          <span className="flex items-center">
            <MapPin className="w-3.5 h-3.5 mr-1" /> {campaign.targetLocation}
          </span>
          <span>Version v{template.version}</span>
        </div>

        {pendingQueueCount > 0 && (
          <div className="bg-amber-500/20 border border-amber-400/40 rounded-lg p-2.5 flex items-center justify-between text-xs text-amber-200">
            <span>{pendingQueueCount} offline submission(s) pending sync</span>
            <button
              type="button"
              onClick={syncPendingQueue}
              className="px-2 py-1 bg-amber-500 text-slate-950 font-bold rounded hover:bg-amber-400 transition-colors"
            >
              Sync Now
            </button>
          </div>
        )}
      </Card>

      {/* Global Location Capture Header */}
      <Card className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-700">GPS Coordinates</p>
          <p className="text-xs text-slate-500">
            {location ? `${location.lat}, ${location.lng}` : 'Not captured yet'}
          </p>
          {gpsError && <p className="mt-1 max-w-xs text-xs font-medium text-rose-600">{gpsError}</p>}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => getGpsLocation()}
          isLoading={isGettingGps}
        >
          <MapPin className="w-4 h-4 mr-1 text-sky-600" />
          {location ? 'Update GPS' : 'Capture GPS'}
        </Button>
      </Card>

      {/* Dynamic Questions List */}
      <div className="space-y-4">
        {template.questions.map((q, idx) => {
          if (!isQuestionVisible(q)) return null;

          return (
            <Card key={q.id} className="space-y-3">
              <label className="block text-sm font-bold text-slate-900">
                {idx + 1}. {q.label} {q.required && <span className="text-rose-500">*</span>}
              </label>

              {/* Text Input */}
              {q.type === 'text' && (
                <input
                  type="text"
                  value={answers[q.id] || ''}
                  onChange={(e) => handleInputChange(q.id, e.target.value)}
                  placeholder="Enter text response..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  required={q.required}
                />
              )}

              {/* Number Input */}
              {q.type === 'number' && (
                <input
                  type="number"
                  value={answers[q.id] || ''}
                  onChange={(e) => handleInputChange(q.id, e.target.value)}
                  placeholder="Enter numeric response..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  required={q.required}
                />
              )}

              {/* Single Choice (Radio) */}
              {q.type === 'single_choice' && (
                <div className="space-y-2">
                  {(q.options || []).map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center space-x-3 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={(e) => handleInputChange(q.id, e.target.value)}
                        className="w-4 h-4 text-sky-600 focus:ring-sky-500 border-slate-300"
                        required={q.required}
                      />
                      <span className="text-sm font-medium text-slate-700">{opt}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Multi Choice (Checkboxes) */}
              {q.type === 'multi_choice' && (
                <div className="space-y-2">
                  {(q.options || []).map((opt) => {
                    const isChecked = (answers[q.id] || []).includes(opt);
                    return (
                      <label
                        key={opt}
                        className="flex items-center space-x-3 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleMultiChoiceToggle(q.id, opt)}
                          className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500 border-slate-300"
                        />
                        <span className="text-sm font-medium text-slate-700">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {/* Rating (1 to 5 Stars) */}
              {q.type === 'rating' && (
                <div className="flex items-center space-x-2 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => handleInputChange(q.id, star)}
                      className="p-1.5 focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          (answers[q.id] || 0) >= star
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-semibold text-slate-500 ml-2">
                    {answers[q.id] ? `${answers[q.id]} / 5 Stars` : 'Rate'}
                  </span>
                </div>
              )}

              {/* Photo Upload (Cloudinary Image) */}
              {q.type === 'photo' && (
                <div className="space-y-3">
                  {answers[q.id] ? (
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 max-w-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={answers[q.id]}
                        alt="Uploaded survey photo"
                        className="w-full h-40 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleInputChange(q.id, undefined)}
                        className="absolute top-2 right-2 bg-rose-600 text-white rounded-full p-1 text-xs hover:bg-rose-700"
                      >
                        ✕ Remove
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
                      <Camera className="w-8 h-8 text-sky-600 mb-2" />
                      <span className="text-xs font-semibold text-slate-700">
                        {uploadingQuestions[q.id]
                          ? 'Uploading Photo to Cloudinary...'
                          : 'Take Photo or Choose File'}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1">
                        Direct secure Cloudinary image upload
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingQuestions[q.id]}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(q.id, file, 'image');
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}

              {/* Document Upload (Cloudinary Raw Document) */}
              {q.type === 'document' && (
                <div className="space-y-3">
                  {answers[q.id] ? (
                    <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <div className="flex items-center space-x-2 truncate">
                        <FileText className="w-5 h-5 text-sky-600 flex-shrink-0" />
                        <a
                          href={answers[q.id]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-sky-600 underline font-medium truncate"
                        >
                          View Uploaded Document
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleInputChange(q.id, undefined)}
                        className="text-xs text-rose-600 font-bold ml-2 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
                      <Upload className="w-8 h-8 text-sky-600 mb-2" />
                      <span className="text-xs font-semibold text-slate-700">
                        {uploadingQuestions[q.id]
                          ? 'Uploading Document to Cloudinary...'
                          : 'Select PDF or Document File'}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.txt"
                        disabled={uploadingQuestions[q.id]}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(q.id, file, 'raw');
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}

              {/* Date Input */}
              {q.type === 'date' && (
                <input
                  type="date"
                  value={answers[q.id] || ''}
                  onChange={(e) => handleInputChange(q.id, e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  required={q.required}
                />
              )}
            </Card>
          );
        })}
      </div>

      <div className="pt-4">
        <Button type="submit" variant="primary" size="lg" className="w-full py-3" isLoading={isSubmitting}>
          <Send className="w-5 h-5 mr-2" /> Submit Survey Response
        </Button>
      </div>
    </form>
  );
};
