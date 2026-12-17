import React, { useEffect, useState } from "react";
import { CheckCircle2, FileText, Loader2, Upload } from "lucide-react";
import { apiRequest, API_BASE } from "../api";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner, LoadingState } from "../components/UIStates";

export default function CandidateProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    location: "",
    education: "",
    skills: "",
    experience_level: "Fresher",
    looking_for: "Both",
  });
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setLoading(true);
    apiRequest("/candidate/profile")
      .then((data) => {
        setProfile(data);
        setForm({
          full_name: user?.full_name || "",
          phone: data.phone || "",
          location: data.location || "",
          education: data.education || "",
          skills: data.skills || "",
          experience_level: data.experience_level || "Fresher",
          looking_for: data.looking_for || "Both",
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user?.full_name]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const updated = await apiRequest("/candidate/profile", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      setProfile(updated);
      await refreshUser();
      setSuccess("Profile saved! One-click apply and skill matching are enabled.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setSuccess("");
    if (file.size > 2 * 1024 * 1024) {
      setError("Resume PDF must be 2 MB or smaller.");
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      const updated = await apiRequest("/candidate/resume", {
        method: "POST",
        body: fd,
      });
      setProfile(updated);
      await refreshUser();
      setSuccess("Resume PDF uploaded successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <LoadingState message="Loading your profile..." />;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Candidate Profile</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Save your skills and preferences for one-click job and internship applications.
          </p>
        </div>
        {profile?.is_profile_complete ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" /> Ready to Apply
          </span>
        ) : (
          <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
            Incomplete Profile
          </span>
        )}
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Phone Number *</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="9876543210"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Location *</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Bengaluru"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
              Experience Level *
            </label>
            <select
              value={form.experience_level}
              onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
            >
              <option value="Fresher">Fresher</option>
              <option value="1-3">1-3 years</option>
              <option value="3+">3+ years</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Looking For *</label>
            <select
              value={form.looking_for}
              onChange={(e) => setForm({ ...form, looking_for: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
            >
              <option value="Internship">Internship</option>
              <option value="Job">Job</option>
              <option value="Both">Both</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Education *</label>
          <input
            type="text"
            required
            value={form.education}
            onChange={(e) => setForm({ ...form, education: e.target.value })}
            placeholder="e.g. B.Com, Bangalore University"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
            Skills (comma-separated) *
          </label>
          <textarea
            rows={2}
            required
            value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })}
            placeholder="e.g. Inventory, Basic Excel, Customer Service, Canva"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white text-sm">
            <FileText className="w-4 h-4 text-teal-600" />
            Resume PDF (optional, max 2 MB)
          </div>
          {profile?.resume_path ? (
            <a
              href={`${API_BASE}${profile.resume_path}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium text-teal-600 hover:underline block"
            >
              View uploaded resume &rarr;
            </a>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">No resume uploaded yet.</p>
          )}
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {uploading ? "Uploading..." : "Upload PDF"}
          <input type="file" accept="application/pdf,.pdf" onChange={handleResumeUpload} className="hidden" />
        </label>
      </div>
    </div>
  );
}
