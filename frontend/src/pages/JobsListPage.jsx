import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, MapPin, Search, Share2, Sparkles } from "lucide-react";
import { apiRequest, whatsappShareUrl } from "../api";
import { useAuth } from "../context/AuthContext";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";

export default function JobsListPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    q: "",
    location: "",
    role: "",
    experience: "",
  });

  const fetchJobs = async (activeFilters = filters) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (activeFilters.q.trim()) params.set("q", activeFilters.q.trim());
      if (activeFilters.location.trim()) params.set("location", activeFilters.location.trim());
      if (activeFilters.role.trim()) params.set("role", activeFilters.role.trim());
      if (activeFilters.experience.trim()) params.set("experience", activeFilters.experience.trim());
      const qs = params.toString();
      const data = await apiRequest(`/jobs${qs ? `?${qs}` : ""}`);
      setJobs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchJobs(filters);
  };

  const resetFilters = () => {
    const empty = { q: "", location: "", role: "", experience: "" };
    setFilters(empty);
    fetchJobs(empty);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Browse Local Jobs</h1>
          <p className="text-sm text-slate-500 mt-1">
            {user?.role === "candidate"
              ? "Sorted by skill match score against your candidate profile."
              : "Discover open positions from verified small businesses."}
          </p>
        </div>
        {user?.role === "candidate" && !user?.candidate?.is_profile_complete && (
          <Link
            to="/candidate/profile"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100"
          >
            Complete profile to apply &amp; see skill match &rarr;
          </Link>
        )}
      </div>

      {/* Filters */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm grid sm:grid-cols-2 lg:grid-cols-5 gap-3"
      >
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
            placeholder="Search title, company, or skills..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>
        <input
          type="text"
          value={filters.location}
          onChange={(e) => setFilters((p) => ({ ...p, location: e.target.value }))}
          placeholder="Location (e.g. Bengaluru)"
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        />
        <select
          value={filters.role}
          onChange={(e) => setFilters((p) => ({ ...p, role: e.target.value }))}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        >
          <option value="">All Roles</option>
          <option value="Hospitality">Hospitality</option>
          <option value="Retail">Retail &amp; Billing</option>
          <option value="Operations">Operations</option>
          <option value="Design">Design</option>
          <option value="Logistics">Logistics</option>
        </select>
        <div className="flex gap-2">
          <select
            value={filters.experience}
            onChange={(e) => setFilters((p) => ({ ...p, experience: e.target.value }))}
            className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          >
            <option value="">Any Exp</option>
            <option value="0-1">0-1 years</option>
            <option value="1-3">1-3 years</option>
            <option value="3+">3+ years</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shrink-0"
          >
            Filter
          </button>
        </div>
      </form>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {loading ? (
        <LoadingState message="Loading active jobs..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matching active jobs found"
          description="Try clearing or broadening your search filters."
          action={
            <button
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((job) => {
            const shareText = `Check out this job on BizBridge: ${job.title} at ${job.company} (${job.location}, ${job.salary}) - ${window.location.origin}/jobs/${job.job_id}`;
            return (
              <div
                key={job.job_id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      {job.role_category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {job.match_percentage !== null && job.match_percentage !== undefined && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Sparkles className="w-3 h-3" />
                          {job.match_percentage}% Match
                        </span>
                      )}
                      {job.has_applied && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          Applied
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <Link
                      to={`/jobs/${job.job_id}`}
                      className="text-lg font-bold text-slate-900 hover:text-indigo-600 transition-colors block"
                    >
                      {job.title}
                    </Link>
                    <p className="text-sm font-medium text-slate-600">{job.company}</p>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2">{job.description}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {job.required_skills
                      .split(",")
                      .slice(0, 3)
                      .map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium"
                        >
                          {skill.trim()}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {job.location} &bull; {job.experience}
                    </span>
                    <span className="font-semibold text-slate-900">{job.salary}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/jobs/${job.job_id}`}
                      className="flex-1 text-center py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                    >
                      View &amp; Apply
                    </Link>
                    <a
                      href={whatsappShareUrl(shareText)}
                      target="_blank"
                      rel="noreferrer"
                      title="Share on WhatsApp"
                      className="p-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
