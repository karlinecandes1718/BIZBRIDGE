import React, { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { API_BASE, apiRequest, formatDateTime } from "../api";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

const STATUS_OPTIONS = [
  "Applied",
  "Under Review",
  "Shortlisted",
  "Interview Scheduled",
  "Selected",
  "Rejected",
];

export default function MerchantApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const loadApplications = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/merchant/applications");
      setApplications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const handleStatusChange = async (applicationId, status) => {
    setUpdatingId(applicationId);
    setError("");
    try {
      const updated = await apiRequest(`/merchant/applications/${applicationId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setApplications((prev) =>
        prev.map((a) => (a.application_id === applicationId ? { ...a, status: updated.status } : a))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <LoadingState message="Loading candidate applications..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Applicant Pipeline</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Updating a status sends an instant live notification to the candidate.
        </p>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {applications.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No applications received yet"
          description="Once candidates apply to your jobs or internships, they will appear here."
        />
      ) : (
        <div className="grid gap-4">
          {applications.map((app) => (
            <div
              key={app.application_id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{app.candidate_name}</h3>
                  <StatusBadge status={app.status} />
                  <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full">
                    {app.job?.title} ({app.job?.job_type})
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {app.candidate_email} &bull; {app.candidate_phone || "No phone"} &bull;{" "}
                  {app.candidate_location || "Location N/A"} &bull; Level:{" "}
                  {app.candidate_experience_level || "Fresher"} &bull; Seeking:{" "}
                  {app.candidate_looking_for || "Both"}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Education:</span>{" "}
                  {app.candidate_education || "—"} &bull;{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Skills:</span>{" "}
                  {app.candidate_skills || "—"}
                </p>
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span>Applied {formatDateTime(app.applied_at)}</span>
                  {app.candidate_resume_path && (
                    <a
                      href={`${API_BASE}${app.candidate_resume_path}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-teal-600 font-semibold hover:underline"
                    >
                      View Resume PDF
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label className="text-xs font-semibold text-slate-500">Status:</label>
                <select
                  value={app.status}
                  disabled={updatingId === app.application_id}
                  onChange={(e) => handleStatusChange(app.application_id, e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm font-medium disabled:opacity-50"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
