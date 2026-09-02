'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { Bell, CheckCheck } from 'lucide-react';

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchNotifications = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      // Error handling
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/notifications', { method: 'PUT' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      // Error handling
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center">
            <Bell className="w-6 h-6 mr-2 text-sky-600" /> System Event Notifications
          </h1>
          <p className="text-sm text-slate-500">
            Real-time activity logs, campaign target achievements, and system alerts.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
          <CheckCheck className="w-4 h-4 mr-1 text-sky-600" /> Mark All Read
        </Button>
      </div>

      <Card className="p-0 overflow-hidden divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">No system notifications logged.</div>
        ) : (
          notifications.map((n) => (
            <div key={n._id} className={`p-4 transition-colors ${n.read ? 'bg-white' : 'bg-sky-50/50'}`}>
              <div className="flex items-start justify-between">
                <p className="text-sm font-medium text-slate-800">{n.message}</p>
                <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap ml-4">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
