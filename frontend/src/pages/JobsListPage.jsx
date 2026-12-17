import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, GraduationCap, MapPin, Search, Share2, Sparkles } from "lucide-react";
import { apiRequest, whatsappShareUrl } from "../api";
import { useAuth } from "../context/AuthContext";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";

export default function JobsListPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [initializedForUser, setInitializedForUser] = useState(false);

  const [tab, setTab] = useState("all"); // all | internships | fresher
  const [filters, setFilters] = useState({
    q: "",
    location: "",
    role: "",
    experience: "",
    job_type: "",
    fresher_friendly: false,
    salary_min: 0,
    salary_max: 50000,
    sort: "best_match",
  });

  const fetchJobs = async (activeFilters = filters, activeTab = tab) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (activeFilters.q.trim()) params.set("q", activeFilters.q.trim());
      if (activeFilters.location.trim()) params.set("location", activeFilters.location.trim());
      if (activeFilters.role.trim()) params.set("role", activeFilters.role.trim());
      if (activeFilters.experience.trim()) params.set("experience", activeFilters.experience.trim());

      const effectiveJobType =
        activeTab === "internships" ? "Internship" : activeFilters.job_type;
      if (effectiveJobType) params.set("job_type", effectiveJobType);

      const effectiveFresher =
        activeTab === "fresher" ? true : activeFilters.fresher_friendly;
      if (effectiveFresher) params.set("fresher_friendly", "true");

      if (activeFilters.salary_min > 0) params.set("salary_min", String(activeFilters.salary_min));
      if (activeFilters.salary_max < 50000) params.set("salary_max", String(activeFilters.salary_max));
      if (activeFilters.sort) params.set("sort", activeFilters.sort);

      const qs = params.toString();
      const data = await apiRequest(`/jobs${qs ? `?${qs}` : ""}`);
      setJobs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Default Fresher candidates to Internships / Fresher tab automatically
  useEffect(() => {
    if (!initializedForUser && user) {
      setInitializedForUser(true);
      if (user.role === "candidate" && user.candidate?.experience_level === "Fresher") {
        const defaultTab = user.candidate?.looking_for === "Job" ? "fresher" : "internships";
        setTab(defaultTab);
        fetchJobs(filters, defaultTab);
        return;
      }
    }
    fetchJobs(filters, tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    const nextFilters = {
      ...filters,
      job_type: nextTab === "internships" ? "Internship" : "",
      fresher_friendly: nextTab === "fresher",
    };
    setFilters(nextFilters);
    fetchJobs(nextFilters, nextTab);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchJobs(filters, tab);
  };

  const resetFilters = () => {
    const empty = {
      q: "",
      location: "",
      role: "",
      experience: "",
      job_type: "",
      fresher_friendly: false,
      salary_min: 0,
      salary_max: 50000,
      sort: user?.role === "candidate" ? "best_match" : "newest",
    };
    setTab("all");
    setFilters(empty);
    fetchJobs(empty, "all");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Jobs &amp; Internships
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {user?.role === "candidate"
              ? "Skill-matched roles & paid internships near you."
              : "Discover full-time, part-time, and fresher-friendly internships from local businesses."}
          </p>
        </div>
        {user?.role === "candidate" && !user?.candidate?.is_profile_complete && (
          <Link
            to="/candidate/profile"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100"
          >
            Complete profile to apply &rarr;
          </Link>
        )}
      </div>

      {/* Quick Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
          {[
            { id: "all", label: "All Opportunities" },
            { id: "internships", label: "Internships" },
            { id: "fresher", label: "Fresher Jobs" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabChange(t.id)}
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                tab === t.id
                  ? "bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Sort:</label>
          <select
            value={filters.sort}
            onChange={(e) => {
              const next = { ...filters, sort: e.target.value };
              setFilters(next);
              fetchJobs(next, tab);
            }}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-xs font-semibold"
          >
            <option value="best_match">Best Match</option>
            <option value="newest">Newest First</option>
            <option value="salary_high">Salary High to Low</option>
          </select>
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
              placeholder="Search title, company, or skills..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={filters.location}
            onChange={(e) => setFilters((p) => ({ ...p, location: e.target.value }))}
            placeholder="Location (e.g. Bengaluru)"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
          />
          <select
            value={filters.role}
            onChange={(e) => setFilters((p) => ({ ...p, role: e.target.value }))}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
          >
            <option value="">All Roles</option>
            <option value="Hospitality">Hospitality</option>
            <option value="Retail">Retail &amp; Billing</option>
            <option value="Operations">Operations</option>
            <option value="Marketing">Marketing</option>
            <option value="Design">Design</option>
          </select>
          <select
            value={filters.job_type}
            onChange={(e) => setFilters((p) => ({ ...p, job_type: e.target.value }))}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
          >
            <option value="">All Types</option>
            <option value="Internship">Internship</option>
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
          </select>
        </div>

        {/* Salary Range Slider + Fresher Toggle */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-4 flex-1">
            <div className="flex items-center gap-3 min-w-[240px] flex-1 max-w-md">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                Min Pay: ₹{filters.salary_min.toLocaleString()}
              </span>
              <input
                type="range"
                min="0"
                max="30000"
                step="1000"
                value={filters.salary_min}
                onChange={(e) => setFilters((p) => ({ ...p, salary_min: Number(e.target.value) }))}
                className="w-full accent-teal-600"
              />
            </div>

            <div className="flex items-center gap-3 min-w-[240px] flex-1 max-w-md">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                Max Pay: {filters.salary_max >= 50000 ? "₹50,000+" : `₹${filters.salary_max.toLocaleString()}`}
              </span>
              <input
                type="range"
                min="5000"
                max="50000"
                step="1000"
                value={filters.salary_max}
                onChange={(e) => setFilters((p) => ({ ...p, salary_max: Number(e.target.value) }))}
                className="w-full accent-teal-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.fresher_friendly}
                onChange={(e) => setFilters((p) => ({ ...p, fresher_friendly: e.target.checked }))}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              Fresher friendly only
            </label>
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Reset
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </form>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {loading ? (
        <LoadingState message="Loading opportunities..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matching jobs or internships found"
          description="Try widening your salary range or clearing filters."
          action={
            <button
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
            >
              Show All Opportunities
            </button>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((job) => {
            const shareText = `${job.title} (${job.job_type}) at ${job.company} — ${job.salary_display} (${job.location}). Apply on BizBridge: ${window.location.origin}/jobs/${job.job_id}`;
            return (
              <div
                key={job.job_id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-teal-300 dark:hover:border-teal-700 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Badges row */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {job.job_type === "Internship" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          <GraduationCap className="w-3 h-3" /> Internship
                        </span>
                      ) : job.job_type === "Part-time" ? (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          Part-time
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          Full-time
                        </span>
                      )}

                      {job.fresher_friendly && (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                          Fresher friendly
                        </span>
                      )}

                      {job.is_new && (
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                          New
                        </span>
                      )}
                    </div>

                    {job.match_percentage !== null && job.match_percentage !== undefined && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Sparkles className="w-3 h-3" />
                        {job.match_percentage}% match
                      </span>
                    )}
                  </div>

                  <div>
                    <Link
                      to={`/jobs/${job.job_id}`}
                      className="text-lg font-bold text-slate-900 dark:text-white hover:text-teal-600 transition-colors block"
                    >
                      {job.title}
                    </Link>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{job.company}</p>
                  </div>

                  <div className="text-sm font-bold text-teal-700 dark:text-teal-400">
                    {job.salary_display}
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{job.description}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {job.required_skills
                      .split(",")
                      .slice(0, 3)
                      .map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium"
                        >
                          {skill.trim()}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {job.location} &bull; {job.experience}
                    </span>
                    {job.has_applied && (
                      <span className="text-[11px] font-semibold text-emerald-600">Applied ✓</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/jobs/${job.job_id}`}
                      className="flex-1 text-center py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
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
