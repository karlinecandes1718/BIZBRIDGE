import React, { useEffect, useState } from "react";
import { apiRequest, formatDateTime } from "../api";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

export default function AdminApplicationsPage() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    apiRequest("/admin/applications")
      .then(setApps)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading applications..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">All Applications</h1>
        <p className="text-sm text-slate-500">Audit all candidate applications across merchants.</p>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {apps.length === 0 ? (
        <EmptyState title="No applications recorded yet" />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Candidate</th>
                <th className="px-5 py-3.5">Job &amp; Company</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Applied On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apps.map((a) => (
                <tr key={a.application_id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{a.candidate_name}</div>
                    <div className="text-xs text-slate-500">{a.candidate_email}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-slate-900">{a.job?.title}</div>
                    <div className="text-xs text-slate-500">{a.job?.company}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {formatDateTime(a.applied_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
