import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, Loader2, User, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner } from "../components/UIStates";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("candidate");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    // merchant
    business_name: "",
    owner_name: "",
    address: "",
    category: "Retail",
    // candidate
    location: "",
    education: "",
    skills: "",
    experience: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        role,
        phone: form.phone || undefined,
      };
      if (role === "merchant") {
        payload.business_name = form.business_name;
        payload.owner_name = form.owner_name || form.full_name;
        payload.address = form.address;
        payload.category = form.category;
      } else {
        payload.location = form.location || undefined;
        payload.education = form.education || undefined;
        payload.skills = form.skills || undefined;
        payload.experience = form.experience || undefined;
      }
      const user = await register(payload);
      if (user.role === "merchant") navigate("/merchant/dashboard");
      else navigate("/candidate/profile");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-slate-900">Create your BizBridge account</h1>
          <p className="text-sm text-slate-500">Choose whether you are looking for jobs or running a business</p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole("candidate")}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              role === "candidate"
                ? "border-indigo-600 bg-indigo-50/70"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <User className={`w-5 h-5 mb-1.5 ${role === "candidate" ? "text-indigo-600" : "text-slate-400"}`} />
            <div className="font-bold text-sm text-slate-900">Candidate</div>
            <div className="text-xs text-slate-500">Browse &amp; apply to local jobs</div>
          </button>

          <button
            type="button"
            onClick={() => setRole("merchant")}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              role === "merchant"
                ? "border-emerald-600 bg-emerald-50/70"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <Building2 className={`w-5 h-5 mb-1.5 ${role === "merchant" ? "text-emerald-600" : "text-slate-400"}`} />
            <div className="font-bold text-sm text-slate-900">Merchant &amp; Recruiter</div>
            <div className="text-xs text-slate-500">Accept QR payments + hire staff</div>
          </button>
        </div>

        <ErrorBanner error={error} onDismiss={() => setError("")} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => update("full_name", e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password (min 6 chars) *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Phone {role === "merchant" ? "*" : "(optional)"}
              </label>
              <input
                type="text"
                required={role === "merchant"}
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="9876543210"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {role === "merchant" ? (
            <div className="pt-2 border-t border-slate-100 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Business Details (auto-generates QR &amp; Payment Code)
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Business Name *</label>
                  <input
                    type="text"
                    required
                    value={form.business_name}
                    onChange={(e) => update("business_name", e.target.value)}
                    placeholder="e.g. Fresh Bean Roasters"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => update("category", e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="Food & Beverage">Food &amp; Beverage</option>
                    <option value="Retail">Retail</option>
                    <option value="Services & Print">Services &amp; Print</option>
                    <option value="Health & Pharmacy">Health &amp; Pharmacy</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Shop Address *</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => update("address", e.target.value)}
                  placeholder="Street, Area, City"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-100 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Candidate Quick Profile (you can also complete this later)
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">City / Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => update("location", e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Experience</label>
                  <select
                    value={form.experience}
                    onChange={(e) => update("experience", e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="">Select experience...</option>
                    <option value="0-1 years">0-1 years</option>
                    <option value="1-3 years">1-3 years</option>
                    <option value="3+ years">3+ years</option>
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Education</label>
                  <input
                    type="text"
                    value={form.education}
                    onChange={(e) => update("education", e.target.value)}
                    placeholder="e.g. B.Com / Diploma"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Skills (comma-separated)</label>
                  <input
                    type="text"
                    value={form.skills}
                    onChange={(e) => update("skills", e.target.value)}
                    placeholder="POS Billing, Customer Service"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
