'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button, ErrorState, LoadingState } from '@/components/ui';
import { fetchJson } from '@/lib/client-fetch';
import { FileSpreadsheet, Download, CheckCircle, Info } from 'lucide-react';

export default function AdminExportPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function loadCampaigns() {
      setError(false);
      try {
        const data = await fetchJson<any[]>('/api/admin/campaigns');
        setCampaigns(data);
        if (data.length > 0) {
          setSelectedCampaignId(data[0]._id);
        }
      } catch (err) {
        console.error('Failed to load export campaigns:', err);
        setError(true);
      } finally {
        setIsLoading(false);
      }
    }
    loadCampaigns();
  }, []);

  const handleExport = async () => {
    if (!selectedCampaignId) return;
    setIsExporting(true);

    try {
      const exportUrl = `/api/admin/export?campaignId=${selectedCampaignId}`;
      const res = await fetch(exportUrl, { cache: 'no-store' });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(`Export failed: ${err.error || 'Server error'}`);
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;

      const selectedCamp = campaigns.find((c) => c._id === selectedCampaignId);
      const filename = `${selectedCamp?.name || 'Campaign'}_Responses.xlsx`;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`Export error: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const currentCampaign = campaigns.find((c) => c._id === selectedCampaignId);

  if (isLoading) {
    return <LoadingState minHeight="min-h-[400px]" />;
  }

  if (error) return <ErrorState onRetry={() => window.location.reload()} />;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center">
          <FileSpreadsheet className="w-6 h-6 mr-2 text-emerald-600" /> Dynamic Excel Response Exporter
        </h1>
        <p className="text-sm text-slate-500">
          Generate formatted `.xlsx` spreadsheets dynamically aligned to survey question schemas.
        </p>
      </div>

      <Card className="space-y-6 p-6">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Select Campaign to Export *
          </label>
          <select
            value={selectedCampaignId}
            onChange={(e) => setSelectedCampaignId(e.target.value)}
            className="w-full px-4 py-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none"
          >
            {campaigns.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.responseCount || 0} Responses)
              </option>
            ))}
          </select>
        </div>

        {currentCampaign && (
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Export Formatting Rules
            </h4>
            <ul className="text-xs text-slate-700 space-y-2">
              <li className="flex items-start">
                <CheckCircle className="w-4 h-4 text-emerald-500 mr-2 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Dynamic Columns:</strong> Columns generated in exact question order for template version v{currentCampaign.surveyTemplateVersion}.
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="w-4 h-4 text-emerald-500 mr-2 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Cloudinary Attachments:</strong> Photos and raw document answers export as clickable Cloudinary URL hyperlinks.
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="w-4 h-4 text-emerald-500 mr-2 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>GPS Locations:</strong> Lat/Lng values exported with clickable Google Maps links.
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="w-4 h-4 text-emerald-500 mr-2 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Serverless Streaming:</strong> Buffer stream download response directly via HTTP without writing file bytes to disk.
                </span>
              </li>
            </ul>
          </div>
        )}

        <div className="pt-2">
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800"
            onClick={handleExport}
            isLoading={isExporting}
            disabled={!selectedCampaignId}
          >
            <Download className="w-5 h-5 mr-2" /> Export .XLSX Spreadsheet
          </Button>
        </div>
      </Card>
    </div>
  );
}
