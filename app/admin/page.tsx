'use client';

import React, { useEffect, useState } from 'react';
import { Card, Badge, Button } from '@/components/ui';
import Link from 'next/link';
import { Target, Users, Calendar, TrendingUp, BarChart3, FileSpreadsheet, Plus, AlertTriangle } from 'lucide-react';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<any>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadOverview() {
      try {
        const [analyticsRes, campaignsRes] = await Promise.all([
          fetch('/api/admin/analytics'),
          fetch('/api/admin/campaigns'),
        ]);

        if (analyticsRes.ok && campaignsRes.ok) {
          const analyticsData = await analyticsRes.json();
          const campaignsData = await campaignsRes.json();
          setStats(analyticsData.overviewStats);
          setCampaigns(campaignsData);
        }
      } catch (err) {
        // Error handling
      } finally {
        setIsLoading(false);
      }
    }
    loadOverview();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  const activeCampaigns = campaigns.filter((c) => c.status === 'active');

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Admin Overview Dashboard</h1>
          <p className="text-sm text-slate-500">
            Real-time campaign KPIs, field responses, and agent metrics across AvencixAI.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link href="/admin/campaigns">
            <Button variant="primary" size="sm">
              <Plus className="w-4 h-4 mr-1.5" /> Create Campaign
            </Button>
          </Link>
          <Link href="/admin/export">
            <Button variant="outline" size="sm">
              <FileSpreadsheet className="w-4 h-4 mr-1.5 text-emerald-600" /> Export Excel
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="space-y-2 border-l-4 border-l-sky-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Campaigns</span>
            <Target className="w-5 h-5 text-sky-600" />
          </div>
          <div className="text-3xl font-black text-slate-900">{stats?.activeCampaigns || 0}</div>
          <p className="text-[11px] text-slate-400">Currently running in the field</p>
        </Card>

        <Card className="space-y-2 border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Responses Today</span>
            <TrendingUp className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-slate-900">{stats?.responsesToday || 0}</div>
          <p className="text-[11px] text-emerald-600 font-semibold">Submitted today</p>
        </Card>

        <Card className="space-y-2 border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Responses This Week</span>
            <Calendar className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-slate-900">{stats?.responsesThisWeek || 0}</div>
          <p className="text-[11px] text-slate-400">Last 7 days total</p>
        </Card>

        <Card className="space-y-2 border-l-4 border-l-purple-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Field Agents</span>
            <Users className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-3xl font-black text-slate-900">{stats?.activeAgents || 0}</div>
          <p className="text-[11px] text-slate-400">Registered active accounts</p>
        </Card>
      </div>

      {/* Active Campaigns Progress Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Campaign Target Tracker</h2>
          <Link href="/admin/analytics" className="text-xs text-sky-600 font-semibold hover:underline flex items-center">
            <BarChart3 className="w-3.5 h-3.5 mr-1" /> View Full Analytics
          </Link>
        </div>

        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-100/70 text-slate-700 text-xs uppercase font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Campaign Name</th>
                  <th className="px-5 py-3.5">Survey Template</th>
                  <th className="px-5 py-3.5">Target Location</th>
                  <th className="px-5 py-3.5">Responses / Target</th>
                  <th className="px-5 py-3.5">Progress</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-400 text-xs">
                      No campaigns found. Create your first campaign above!
                    </td>
                  </tr>
                ) : (
                  campaigns.map((camp) => (
                    <tr key={camp._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-bold text-slate-900">{camp.name}</td>
                      <td className="px-5 py-4 text-xs font-medium text-slate-600">
                        {camp.surveyTemplateId?.title || 'Template'} (v{camp.surveyTemplateVersion})
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">{camp.targetLocation}</td>
                      <td className="px-5 py-4 font-semibold text-slate-800 text-xs">
                        {camp.responseCount} / {camp.targetResponseCount}
                      </td>
                      <td className="px-5 py-4 min-w-[160px]">
                        <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-2 rounded-full ${
                              camp.progressPercentage >= 100 ? 'bg-emerald-500' : 'bg-sky-500'
                            }`}
                            style={{ width: `${camp.progressPercentage}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          {camp.progressPercentage}% Completed
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant={camp.status === 'active' ? 'green' : 'gray'}>
                          {camp.status}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
