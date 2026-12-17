import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, MapPin } from "lucide-react";
import { apiRequest, formatDateTime } from "../api";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

export default function CandidateApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    apiRequest("/candidate/applications")
      .then(setApplications)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading your applications..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
          <p className="text-sm text-slate-500">Track status updates from hiring merchants in real time.</p>
        </div>
        <Link
          to="/jobs"
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          Browse More Jobs
        </Link>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="You haven't applied to any jobs yet"
          description="Explore open roles near you and apply with one click once your profile is complete."
          action={
            <Link
              to="/jobs"
              className="inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Explore Jobs
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {applications.map((app) => (
            <div
              key={app.application_id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/jobs/${app.job_id}`}
                    className="text-lg font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {app.job?.title || `Job #${app.job_id}`}
                  </Link>
                  <StatusBadge status={app.status} />
                </div>
                {app.job && (
                  <p className="text-sm text-slate-600 flex flex-wrap items-center gap-2">
                    <span className="font-medium">{app.job.company}</span>
                    <span>&bull;</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> {app.job.location}
                    </span>
                    <span>&bull;</span>
                    <span className="font-semibold text-slate-800">{app.job.salary}</span>
                  </p>
                )}
                <p className="text-xs text-slate-400">Applied {formatDateTime(app.applied_at)}</p>
              </div>

              <Link
                to={`/jobs/${app.job_id}`}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 text-center shrink-0"
              >
                View Job
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
