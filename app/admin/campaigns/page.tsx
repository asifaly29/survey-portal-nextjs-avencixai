'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Button, Badge, Modal } from '@/components/ui';
import { Plus, Target, Users, Calendar, MapPin, CheckCircle, PauseCircle, PlayCircle, Edit3, Eye, Trash2 } from 'lucide-react';

export default function AdminCampaignsPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [surveyTemplateId, setSurveyTemplateId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [targetLocation, setTargetLocation] = useState('');
  const [targetResponseCount, setTargetResponseCount] = useState(50);
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([]);

  // Detail / Edit Modal State
  const [editingCampaign, setEditingCampaign] = useState<any | null>(null);
  const [editName, setEditName] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editTargetLocation, setEditTargetLocation] = useState('');
  const [editTargetResponseCount, setEditTargetResponseCount] = useState(50);
  const [editStatus, setEditStatus] = useState<'active' | 'completed' | 'paused'>('active');
  const [editSelectedAgentIds, setEditSelectedAgentIds] = useState<string[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete Confirmation Modal State
  const [campaignToDelete, setCampaignToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [cRes, tRes, uRes] = await Promise.all([
        fetch('/api/admin/campaigns'),
        fetch('/api/templates'),
        fetch('/api/admin/users'),
      ]);

      if (cRes.ok && tRes.ok && uRes.ok) {
        const cData = await cRes.json();
        const tData = await tRes.json();
        const uData = await uRes.json();

        setCampaigns(cData);
        setTemplates(tData);
        setAgents(uData.filter((u: any) => u.role === 'agent'));

        if (tData.length > 0 && !surveyTemplateId) {
          setSurveyTemplateId(tData[0]._id);
        }
      }
    } catch (err) {
      // Error handling
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !surveyTemplateId || !startDate || !endDate || !targetLocation) {
      alert('Please fill in all required fields');
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch('/api/admin/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          surveyTemplateId,
          startDate,
          endDate,
          targetLocation,
          targetResponseCount: Number(targetResponseCount),
          assignedAgents: selectedAgentIds,
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setName('');
        setSelectedAgentIds([]);
        await loadData();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error || 'Failed to create campaign'}`);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenEditModal = (camp: any) => {
    setEditingCampaign(camp);
    setEditName(camp.name);
    setEditStartDate(camp.startDate ? new Date(camp.startDate).toISOString().split('T')[0] : '');
    setEditEndDate(camp.endDate ? new Date(camp.endDate).toISOString().split('T')[0] : '');
    setEditTargetLocation(camp.targetLocation || '');
    setEditTargetResponseCount(camp.targetResponseCount || 50);
    setEditStatus(camp.status || 'active');
    
    const assignedIds = camp.assignedAgents ? camp.assignedAgents.map((ag: any) => typeof ag === 'string' ? ag : ag._id) : [];
    setEditSelectedAgentIds(assignedIds);
  };

  const handleSaveCampaignEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCampaign) return;

    setIsSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${editingCampaign._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          startDate: editStartDate,
          endDate: editEndDate,
          targetLocation: editTargetLocation,
          targetResponseCount: Number(editTargetResponseCount),
          status: editStatus,
          assignedAgents: editSelectedAgentIds,
        }),
      });

      if (res.ok) {
        setEditingCampaign(null);
        await loadData();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error || 'Failed to update campaign'}`);
      }
    } catch (err: any) {
      alert(`Update failed: ${err.message}`);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleToggleStatus = async (campaignId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'paused' : 'active';
    try {
      const res = await fetch('/api/admin/campaigns', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId, status: nextStatus }),
      });
      if (res.ok) {
        await loadData();
      }
    } catch (err) {
      // Error handling
    }
  };

  const handleDeleteCampaign = async () => {
    if (!campaignToDelete) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${campaignToDelete._id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });

      if (res.ok) {
        setCampaignToDelete(null);
        await loadData();
        alert(`Campaign "${campaignToDelete.name}" has been deleted successfully. All assigned agents can no longer see this campaign.`);
      } else {
        const err = await res.json();
        alert(`Error deleting campaign: ${err.error || 'Unknown error'}`);
      }
    } catch (err: any) {
      alert(`Failed to delete campaign: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading && campaigns.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Campaign Management</h1>
          <p className="text-sm text-slate-500">
            Create survey campaigns, set target response counts, and assign field agents.
          </p>
        </div>
        <Button variant="primary" onClick={() => setIsModalOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" /> Launch New Campaign
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campaigns.map((camp) => (
          <Card key={camp._id} className="space-y-4 relative flex flex-col justify-between hover:border-sky-300 transition-colors">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <h3 className="font-bold text-slate-900 text-lg leading-snug">{camp.name}</h3>
                <Badge variant={camp.status === 'active' ? 'green' : camp.status === 'paused' ? 'amber' : 'gray'}>
                  {camp.status}
                </Badge>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center">
                  <Target className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
                  Template: <strong className="ml-1 text-slate-800">{camp.surveyTemplateId?.title || 'Template'} (v{camp.surveyTemplateVersion})</strong>
                </p>
                <p className="flex items-center">
                  <MapPin className="w-3.5 h-3.5 mr-1.5 text-rose-500" />
                  Target Location: <span className="ml-1">{camp.targetLocation}</span>
                </p>
                <p className="flex items-center">
                  <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                  Dates: {new Date(camp.startDate).toLocaleDateString()} – {new Date(camp.endDate).toLocaleDateString()}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-500">Target Progress</span>
                  <span className="text-slate-900">
                    {camp.responseCount} / {camp.targetResponseCount} ({camp.progressPercentage}%)
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-2 rounded-full ${
                      camp.progressPercentage >= 100 ? 'bg-emerald-500' : 'bg-sky-500'
                    }`}
                    style={{ width: `${camp.progressPercentage}%` }}
                  />
                </div>
              </div>

              <div className="pt-2">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Assigned Field Agents ({camp.assignedAgents?.length || 0})
                </p>
                <div className="flex flex-wrap gap-1">
                  {camp.assignedAgents && camp.assignedAgents.length > 0 ? (
                    camp.assignedAgents.map((ag: any) => (
                      <span
                        key={typeof ag === 'string' ? ag : ag._id}
                        className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-medium border border-slate-200"
                      >
                        {typeof ag === 'string' ? ag : ag.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-slate-400">No agents assigned yet</span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between space-x-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs"
                onClick={() => router.push(`/admin/campaigns/${camp._id}`)}
              >
                <Eye className="w-3.5 h-3.5 mr-1" /> View Responses
              </Button>

              <button
                onClick={() => handleToggleStatus(camp._id, camp.status)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                title={camp.status === 'active' ? 'Pause Campaign' : 'Activate Campaign'}
              >
                {camp.status === 'active' ? (
                  <PauseCircle className="w-4 h-4 text-amber-500" />
                ) : (
                  <PlayCircle className="w-4 h-4 text-emerald-500" />
                )}
              </button>

              <button
                onClick={() => setCampaignToDelete(camp)}
                className="p-2 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                title="Delete Campaign"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </Card>
        ))}
      </div>

      {/* Create Campaign Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Launch New Campaign">
        <form onSubmit={handleCreateCampaign} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Q3 Metro Mobile Shopkeepers Survey"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Survey Template *</label>
            <select
              required
              value={surveyTemplateId}
              onChange={(e) => setSurveyTemplateId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
            >
              {templates.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title} (v{t.version} - {t.category})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Date *</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Location *</label>
              <input
                type="text"
                required
                value={targetLocation}
                onChange={(e) => setTargetLocation(e.target.value)}
                placeholder="e.g. Mumbai & Delhi Metro"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Response Count *</label>
              <input
                type="number"
                required
                min="1"
                value={targetResponseCount}
                onChange={(e) => setTargetResponseCount(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assign Field Agents ({selectedAgentIds.length} selected)
            </label>
            <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1.5">
              {agents.map((ag) => (
                <label key={ag._id} className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer p-1 hover:bg-slate-50 rounded">
                  <input
                    type="checkbox"
                    checked={selectedAgentIds.includes(ag._id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedAgentIds([...selectedAgentIds, ag._id]);
                      } else {
                        setSelectedAgentIds(selectedAgentIds.filter((id) => id !== ag._id));
                      }
                    }}
                    className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500 border-slate-300"
                  />
                  <span className="font-medium">{ag.name}</span>
                  <span className="text-slate-400">({ag.email})</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreating}>
              Create & Launch Campaign
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Campaign Detail Modal */}
      <Modal isOpen={!!editingCampaign} onClose={() => setEditingCampaign(null)} title="Campaign Details & Settings">
        {editingCampaign && (
          <form onSubmit={handleSaveCampaignEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Name *</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
              <span className="font-bold text-slate-700">Linked Template:</span>{' '}
              <span className="text-slate-900 font-semibold">{editingCampaign.surveyTemplateId?.title || 'Template'} (v{editingCampaign.surveyTemplateVersion})</span>
              <p className="text-[11px] text-slate-500">
                Category: {editingCampaign.surveyTemplateId?.category || 'general'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">End Date *</label>
                <input
                  type="date"
                  required
                  value={editEndDate}
                  onChange={(e) => setEditEndDate(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Location *</label>
                <input
                  type="text"
                  required
                  value={editTargetLocation}
                  onChange={(e) => setEditTargetLocation(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Response Count *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={editTargetResponseCount}
                  onChange={(e) => setEditTargetResponseCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Status *</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as any)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Field Agents ({editSelectedAgentIds.length} selected)
              </label>
              <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1.5">
                {agents.map((ag) => (
                  <label key={ag._id} className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer p-1 hover:bg-slate-50 rounded">
                    <input
                      type="checkbox"
                      checked={editSelectedAgentIds.includes(ag._id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setEditSelectedAgentIds([...editSelectedAgentIds, ag._id]);
                        } else {
                          setEditSelectedAgentIds(editSelectedAgentIds.filter((id) => id !== ag._id));
                        }
                      }}
                      className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500 border-slate-300"
                    />
                    <span className="font-medium">{ag.name}</span>
                    <span className="text-slate-400">({ag.email})</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setEditingCampaign(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={isSavingEdit}>
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Campaign Confirmation Modal */}
      <Modal isOpen={!!campaignToDelete} onClose={() => setCampaignToDelete(null)} title="Delete Campaign">
        {campaignToDelete && (
          <div className="space-y-4">
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-4">
              <p className="text-sm text-rose-900 font-medium">
                You are about to delete the campaign <strong>"{campaignToDelete.name}"</strong>
              </p>
            </div>

            <div className="space-y-2 text-sm text-slate-600">
              <p>This action will:</p>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                <li>Permanently delete the campaign</li>
                <li>Remove it from all {campaignToDelete.assignedAgents?.length || 0} assigned agents' visible campaigns</li>
                <li>Delete all {campaignToDelete.responseCount || 0} associated survey responses</li>
                <li>Cannot be undone</li>
              </ul>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-xs text-amber-900">
                <strong>Note:</strong> Once deleted, agents will no longer see this campaign in their "My Campaigns" list.
              </p>
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setCampaignToDelete(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                isLoading={isDeleting}
                onClick={handleDeleteCampaign}
              >
                <Trash2 className="w-4 h-4 mr-1" /> Delete Campaign
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
