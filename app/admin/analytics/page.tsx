'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button, Modal, ErrorState, LoadingState } from '@/components/ui';
import { fetchJson } from '@/lib/client-fetch';
import { AnalyticsCharts } from '@/components/analytics/AnalyticsCharts';
import { LocationMap } from '@/components/analytics/LocationMap';
import { SurveyDetailView } from '@/components/survey/SurveyDetailView';
import { MapPin, BarChart3, Filter, RefreshCw } from 'lucide-react';

export default function AdminAnalyticsPage() {
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedResponseId, setSelectedResponseId] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const fetchAnalytics = async (campaignId?: string) => {
    setIsLoading(true);
    setError(false);
    try {
      const url = campaignId
        ? `/api/admin/analytics?campaignId=${campaignId}`
        : '/api/admin/analytics';
      setAnalyticsData(await fetchJson<any>(url));
    } catch (err) {
      console.error('Failed to load analytics:', err);
      setError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    async function init() {
      try {
        setCampaigns(await fetchJson<any[]>('/api/admin/campaigns'));
        await fetchAnalytics();
      } catch (err) {
        console.error('Failed to load analytics filters:', err);
        setError(true);
        setIsLoading(false);
      }
    }
    init();
  }, []);

  const handleCampaignFilterChange = (cId: string) => {
    setSelectedCampaignId(cId);
    fetchAnalytics(cId);
  };

  if (isLoading && !analyticsData) {
    return (
        <LoadingState minHeight="min-h-[400px]" />
    );
  }

      if (error) return <ErrorState onRetry={() => fetchAnalytics(selectedCampaignId)} />;

  return (
    <div className="space-y-8">
      {/* Header & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center">
            <BarChart3 className="w-6 h-6 mr-2 text-sky-600" />
            Campaign Analytics & Geolocation Spread
          </h1>
          <p className="text-sm text-slate-500">
            MongoDB aggregation metrics, question breakdowns, and Leaflet GPS geolocation mapping.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedCampaignId}
              onChange={(e) => handleCampaignFilterChange(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="">All Campaigns (Overall)</option>
              {campaigns.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchAnalytics(selectedCampaignId)}
            isLoading={isLoading}
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Leaflet Geolocation Map Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center">
            <MapPin className="w-5 h-5 mr-1.5 text-rose-500" /> Geographic Response Distribution (Leaflet)
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            Showing {analyticsData?.mapPoints?.length || 0} GPS submission markers
          </span>
        </div>

        <LocationMap 
          points={analyticsData?.mapPoints || []} 
          onMarkerClick={(responseId) => setSelectedResponseId(responseId)}
        />
      </div>

      {/* Recharts Analytics Charts Section */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Aggregation Pipelines & Charts</h2>
        <AnalyticsCharts
          volumeOverTime={analyticsData?.volumeOverTime || []}
          categoryBreakdown={analyticsData?.categoryBreakdown || []}
          completionRates={analyticsData?.completionRates || []}
        />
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
