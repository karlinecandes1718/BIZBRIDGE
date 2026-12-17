import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, MapPin } from "lucide-react";
import { apiRequest, formatDateTime } from "../api";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

const PIPELINE = ["Applied", "Under Review", "Shortlisted", "Interview Scheduled", "Selected"];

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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Applications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track live hiring status updates from merchants.
          </p>
        </div>
        <Link
          to="/jobs"
          className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
        >
          Browse More Roles
        </Link>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="You haven't applied to any roles yet"
          description="Explore local jobs and paid internships and apply in one click."
          action={
            <Link
              to="/jobs"
              className="inline-block px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
            >
              Explore Jobs &amp; Internships
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {applications.map((app) => {
            const currentIdx = PIPELINE.indexOf(app.status);
            return (
              <div
                key={app.application_id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/jobs/${app.job_id}`}
                        className="text-lg font-bold text-slate-900 dark:text-white hover:text-teal-600"
                      >
                        {app.job?.title || `Job #${app.job_id}`}
                      </Link>
                      <StatusBadge status={app.status} />
                    </div>
                    {app.job && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-2">
                        <span className="font-medium">{app.job.company}</span>
                        <span>&bull;</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> {app.job.location}
                        </span>
                        <span>&bull;</span>
                        <span className="font-semibold text-teal-700 dark:text-teal-400">
                          {app.job.salary_display}
                        </span>
                      </p>
                    )}
                    <p className="text-xs text-slate-400">Applied {formatDateTime(app.applied_at)}</p>
                  </div>

                  <Link
                    to={`/jobs/${app.job_id}`}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 text-center shrink-0"
                  >
                    View Posting
                  </Link>
                </div>

                {/* Status Timeline */}
                {app.status !== "Rejected" && (
                  <div className="grid grid-cols-5 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {PIPELINE.map((stepName, idx) => {
                      const reached = currentIdx >= idx;
                      return (
                        <div key={stepName} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              reached ? "bg-teal-500" : "bg-slate-200 dark:bg-slate-700"
                            }`}
                          />
                          <div
                            className={`text-[10px] font-medium truncate ${
                              reached ? "text-teal-700 dark:text-teal-300" : "text-slate-400"
                            }`}
                          >
                            {stepName}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
