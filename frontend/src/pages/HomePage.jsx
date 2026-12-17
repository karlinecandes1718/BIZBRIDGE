import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [payInput, setPayInput] = useState("");
  const [featuredJobs, setFeaturedJobs] = useState([]);

  useEffect(() => {
    apiRequest("/jobs")
      .then((jobs) => setFeaturedJobs(jobs.slice(0, 3)))
      .catch(() => {});
  }, []);

  const handleQuickPay = (e) => {
    e.preventDefault();
    const cleaned = payInput.trim();
    if (!cleaned) {
      navigate("/pay");
      return;
    }
    const code = cleaned.toUpperCase().startsWith("BIZBRIDGE:")
      ? cleaned.toUpperCase().split("BIZBRIDGE:")[1].trim()
      : cleaned.toUpperCase();
    navigate(`/pay/${encodeURIComponent(code)}`);
  };

  return (
    <div className="space-y-14 pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl px-6 py-12 sm:px-12 sm:py-16 shadow-xl">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-indigo-500/25 rounded-full blur-3xl pointer-events-none" />

        <div className="relative grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" />
              Unified Small-Business Platform
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Hire local talent &amp; accept instant QR payments.
            </h1>
            <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
              BizBridge gives neighborhood shops one business account to receive instant QR payments and recruit local staff — while candidates discover matched jobs near them.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm shadow-lg shadow-indigo-950/50 transition-all"
              >
                <Briefcase className="w-4 h-4" />
                Browse Local Jobs
              </Link>
              <Link
                to="/pay"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm shadow-lg transition-all"
              >
                <QrCode className="w-4 h-4" />
                Pay a Shop
              </Link>
              {!user && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition-all"
                >
                  Register Business / Candidate
                </Link>
              )}
            </div>
          </div>

          {/* Quick Pay Card */}
          <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Instant Shop Checkout</h2>
                <p className="text-xs text-slate-500">No login required for customers</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </div>
            </div>

            <form onSubmit={handleQuickPay} className="space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Enter Payment Code or QR Payload
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={payInput}
                  onChange={(e) => setPayInput(e.target.value)}
                  placeholder="e.g. BB-1001 or BIZBRIDGE:BB-1001"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center gap-1.5 shrink-0"
                >
                  Pay <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Try demo shop code:</span>
              <button
                type="button"
                onClick={() => navigate("/pay/BB-1001")}
                className="font-mono font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg"
              >
                BB-1001 (Sunrise Cafe)
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Value Props */}
      <section className="grid md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Smart Job Matching</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Candidates filter active roles by location, role category, and experience — with live skill-match scoring and application tracking.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">One Business Account</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Merchants register once to unlock a unique <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">BB-XXXX</code> code, printable QR poster, live payment dashboard, and job hiring tools.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Safe Simulated Pay</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Idempotency-protected checkout prevents duplicate submissions, generates instant receipts, and highlights open jobs at the shop.
          </p>
        </div>
      </section>

      {/* Featured Active Jobs */}
      {featuredJobs.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Latest Open Positions</h2>
              <p className="text-sm text-slate-500">Fresh roles from verified BizBridge merchants</p>
            </div>
            <Link
              to="/jobs"
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View all jobs <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {featuredJobs.map((job) => (
              <Link
                key={job.job_id}
                to={`/jobs/${job.job_id}`}
                className="bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      {job.role_category}
                    </span>
                    <span className="text-xs text-slate-500">{job.employment_type}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">{job.title}</h3>
                  <p className="text-sm font-medium text-slate-600">{job.company}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {job.location}
                  </span>
                  <span className="font-semibold text-slate-800">{job.salary}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Demo Guide Box */}
      {!user && (
        <section className="bg-slate-100 border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Ready-to-use Seeded Demo Accounts
            </div>
            <p className="text-xs text-slate-600">
              Merchant: <code>shop@bb.com / shop123</code> &bull; Candidate: <code>ravi@bb.com / ravi123</code> &bull; Admin: <code>admin@bb.com / admin123</code>
            </p>
          </div>
          <Link
            to="/login"
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold text-center shrink-0"
          >
            Go to Login
          </Link>
        </section>
      )}
    </div>
  );
}
