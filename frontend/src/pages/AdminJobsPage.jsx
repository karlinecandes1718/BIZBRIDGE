import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { apiRequest, formatDateTime } from "../api";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadJobs = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/admin/jobs");
      setJobs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleDelete = async (jobId) => {
    if (!window.confirm("Remove this job listing from the platform?")) return;
    try {
      await apiRequest(`/admin/jobs/${jobId}`, { method: "DELETE" });
      setJobs((prev) => prev.filter((j) => j.job_id !== jobId));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState message="Loading all jobs..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">All Job Listings</h1>
        <p className="text-sm text-slate-500">Moderate active and closed jobs across all merchants.</p>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {jobs.length === 0 ? (
        <EmptyState title="No jobs posted on the platform" />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Title &amp; Company</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5">Salary</th>
                <th className="px-5 py-3.5">Apps</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Posted</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((job) => (
                <tr key={job.job_id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{job.title}</div>
                    <div className="text-xs text-slate-500">{job.company}</div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{job.location}</td>
                  <td className="px-5 py-3.5 text-slate-700">{job.salary}</td>
                  <td className="px-5 py-3.5 text-slate-700">{job.application_count ?? 0}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={job.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {formatDateTime(job.created_at)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(job.job_id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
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
