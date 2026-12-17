import React, { useEffect } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatDateTime } from "../api";
import { EmptyState } from "../components/UIStates";

export default function CandidateNotificationsPage() {
  const { notifications, refreshNotifications, markNotificationRead, markAllNotificationsRead } = useAuth();

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Notifications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time application updates from hiring merchants.
          </p>
        </div>
        {notifications.some((n) => !n.is_read) && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
          >
            <CheckCheck className="w-4 h-4 text-teal-600" />
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="When a merchant shortlists or updates your application status, you'll see it here live."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.notification_id}
              className={`rounded-2xl p-4 border transition-all flex items-start justify-between gap-4 ${
                n.is_read
                  ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  : "bg-teal-50/60 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-teal-600" />}
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{n.message}</span>
                </div>
                <p className="text-xs text-slate-400">{formatDateTime(n.created_at)}</p>
              </div>
              {!n.is_read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.notification_id)}
                  className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
