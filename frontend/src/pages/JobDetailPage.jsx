import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Share2,
  Sparkles,
} from "lucide-react";
import { apiRequest, formatDateTime, whatsappShareUrl } from "../api";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

export default function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applying, setApplying] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/jobs/${id}`)
      .then((data) => {
        setJob(data);
        if (data.has_applied) setApplySuccess(true);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, user]);

  const handleApply = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setError("");
    setApplying(true);
    try {
      await apiRequest(`/jobs/${id}/apply`, { method: "POST" });
      setApplySuccess(true);
      setJob((prev) => ({ ...prev, has_applied: true }));
    } catch (err) {
      setError(err.message);
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <LoadingState message="Loading job details..." />;

  if (!job) {
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <ErrorBanner error={error || "Job not found"} />
        <Link to="/jobs" className="text-sm font-semibold text-indigo-600 inline-flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Back to Jobs
        </Link>
      </div>
    );
  }

  const shareText = `Job Opening: ${job.title} at ${job.company} (${job.location}, ${job.salary}). Apply on BizBridge: ${window.location.href}`;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Job Board
      </Link>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                {job.role_category}
              </span>
              <StatusBadge status={job.status} />
              {job.match_percentage !== null && job.match_percentage !== undefined && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Sparkles className="w-3 h-3" /> {job.match_percentage}% Skill Match
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{job.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Building2 className="w-4 h-4 text-slate-400" /> {job.company}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" /> {job.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" /> {job.employment_type}
              </span>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <div className="text-xs uppercase tracking-wider font-semibold text-slate-400">Compensation</div>
            <div className="text-lg font-bold text-emerald-700">{job.salary}</div>
            <div className="text-xs text-slate-500 mt-0.5">Exp: {job.experience}</div>
          </div>
        </div>

        <ErrorBanner error={error} onDismiss={() => setError("")} />

        {user?.role === "candidate" && !user?.candidate?.is_profile_complete && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>Complete your candidate profile before applying to this role.</span>
            <Link
              to="/candidate/profile"
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 text-white font-semibold text-xs text-center shrink-0"
            >
              Complete Profile
            </Link>
          </div>
        )}

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Role Description</h2>
          <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-line">{job.description}</p>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Required Skills</h2>
          <div className="flex flex-wrap gap-2">
            {job.required_skills.split(",").map((skill, idx) => (
              <span
                key={idx}
                className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
              >
                {skill.trim()}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-400">Posted {formatDateTime(job.created_at)}</span>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={whatsappShareUrl(shareText)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm font-semibold transition-colors"
            >
              <Share2 className="w-4 h-4" />
              Share on WhatsApp
            </a>

            {(!user || user.role === "candidate") && (
              applySuccess ? (
                <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Applied &bull;{" "}
                  <Link to="/candidate/applications" className="underline">
                    Track Status
                  </Link>
                </div>
              ) : (
                <button
                  onClick={handleApply}
                  disabled={applying || job.status !== "Active"}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Briefcase className="w-4 h-4" />}
                  {user ? "Apply Now" : "Sign in to Apply"}
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
