import React, { useEffect, useState } from "react";
import { Briefcase, Edit2, Loader2, Plus, Power, Trash2, X } from "lucide-react";
import { apiRequest, formatDateTime } from "../api";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

const EMPTY_JOB = {
  title: "",
  role_category: "Hospitality",
  description: "",
  location: "",
  job_type: "Internship",
  salary_min: 8000,
  salary_max: 12000,
  salary_period: "month",
  duration_months: 3,
  fresher_friendly: true,
  experience: "Fresher",
  required_skills: "",
};

export default function MerchantJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [form, setForm] = useState(EMPTY_JOB);
  const [saving, setSaving] = useState(false);

  const loadJobs = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/merchant/jobs");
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

  const openCreate = () => {
    setEditingJobId(null);
    setForm(EMPTY_JOB);
    setShowForm(true);
  };

  const openEdit = (job) => {
    setEditingJobId(job.job_id);
    setForm({
      title: job.title,
      role_category: job.role_category,
      description: job.description,
      location: job.location,
      job_type: job.job_type,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      salary_period: job.salary_period,
      duration_months: job.duration_months || 3,
      fresher_friendly: job.fresher_friendly,
      experience: job.experience,
      required_skills: job.required_skills,
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        salary_min: Number(form.salary_min),
        salary_max: Number(form.salary_max),
        duration_months: form.job_type === "Internship" ? Number(form.duration_months) : null,
      };
      if (editingJobId) {
        await apiRequest(`/merchant/jobs/${editingJobId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/merchant/jobs", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setShowForm(false);
      await loadJobs();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (job) => {
    const nextStatus = job.status === "Active" ? "Closed" : "Active";
    try {
      await apiRequest(`/merchant/jobs/${job.job_id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadJobs();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm("Remove this posting permanently?")) return;
    try {
      await apiRequest(`/merchant/jobs/${jobId}`, { method: "DELETE" });
      await loadJobs();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manage Jobs &amp; Internships</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Post jobs or fresher internships with salary/stipend ranges and duration.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Post Job / Internship
        </button>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800 rounded-2xl p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {editingJobId ? "Edit Posting" : "Post a New Job or Internship"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Store Operations Intern"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Job Type *</label>
              <select
                value={form.job_type}
                onChange={(e) => setForm({ ...form, job_type: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm"
              >
                <option value="Internship">Internship</option>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                {form.job_type === "Internship" ? "Min Stipend (₹) *" : "Min Salary (₹) *"}
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.salary_min}
                onChange={(e) => setForm({ ...form, salary_min: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                {form.job_type === "Internship" ? "Max Stipend (₹) *" : "Max Salary (₹) *"}
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.salary_max}
                onChange={(e) => setForm({ ...form, salary_max: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Period *</label>
              <select
                value={form.salary_period}
                onChange={(e) => setForm({ ...form, salary_period: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm"
              >
                <option value="month">per month</option>
                <option value="year">per year</option>
              </select>
            </div>
            {form.job_type === "Internship" ? (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Duration (1-12 months) *
                </label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  required
                  value={form.duration_months}
                  onChange={(e) => setForm({ ...form, duration_months: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Experience *
                </label>
                <select
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm"
                >
                  <option value="Fresher">Fresher</option>
                  <option value="0-1 years">0-1 years</option>
                  <option value="1-3 years">1-3 years</option>
                  <option value="3+ years">3+ years</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Category *</label>
              <select
                value={form.role_category}
                onChange={(e) => setForm({ ...form, role_category: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm"
              >
                <option value="Hospitality">Hospitality</option>
                <option value="Retail & Billing">Retail &amp; Billing</option>
                <option value="Operations">Operations</option>
                <option value="Marketing">Marketing</option>
                <option value="Design">Design</option>
                <option value="Sales">Sales</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Location *</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Bengaluru"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                Required Skills *
              </label>
              <input
                type="text"
                required
                value={form.required_skills}
                onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
                placeholder="Inventory, Basic Excel, Customer Service"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.fresher_friendly}
              onChange={(e) => setForm({ ...form, fresher_friendly: e.target.checked })}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            Fresher friendly (open to students &amp; first-time applicants)
          </label>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
              Description (min 10 chars) *
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe responsibilities, learning opportunities, and timings..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingJobId ? "Save Changes" : "Publish Posting"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingState message="Loading your postings..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job or internship postings yet"
          description="Post an opening to attract local talent and freshers."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
            >
              Post Job / Internship
            </button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {jobs.map((job) => (
            <div
              key={job.job_id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{job.title}</h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    {job.job_type}
                  </span>
                  {job.fresher_friendly && (
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700">
                      Fresher friendly
                    </span>
                  )}
                  <StatusBadge status={job.status} />
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {job.application_count ?? 0} applicant{job.application_count === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="text-sm font-semibold text-teal-700 dark:text-teal-400">{job.salary_display}</p>
                <p className="text-xs text-slate-500">
                  {job.role_category} &bull; {job.location} &bull; Posted {formatDateTime(job.created_at)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(job)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(job)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
                    job.status === "Active"
                      ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {job.status === "Active" ? "Close" : "Reopen"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(job.job_id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
