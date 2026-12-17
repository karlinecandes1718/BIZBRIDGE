import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  MapPin,
  QrCode,
  Sparkles,
  Volume2,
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
      ? cleaned.split(":")[1].trim()
      : cleaned;
    navigate(`/pay/${encodeURIComponent(code)}`);
  };

  return (
    <div className="space-y-14 pb-16">
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-teal-950 to-indigo-950 text-white rounded-3xl px-6 py-12 sm:px-12 sm:py-16 shadow-xl">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-teal-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-indigo-500/25 rounded-full blur-3xl pointer-events-none" />

        <div className="relative grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-teal-300">
              <Sparkles className="w-3.5 h-3.5" />
              Real-Time Merchant Soundbox &amp; Fresher Hiring
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Accept instant QR payments &amp; hire local talent.
            </h1>
            <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
              Merchants get a live payment soundbox, QR counter poster, and hiring tools in one business account. Freshers and job seekers discover matched roles and paid internships.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm shadow-lg transition-all"
              >
                <Briefcase className="w-4 h-4" />
                Find a Job / Internship
              </Link>
              <Link
                to="/pay"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm shadow-lg transition-all"
              >
                <QrCode className="w-4 h-4 text-teal-600" />
                Pay a Shop
              </Link>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-100 dark:border-slate-800 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Instant Shop Checkout</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pay by shop code, QR payload, or UPI ID
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </div>
            </div>

            <form onSubmit={handleQuickPay} className="space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Shop Code, QR Text, or UPI ID
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={payInput}
                  onChange={(e) => setPayInput(e.target.value)}
                  placeholder="BB-1001 or sunrisecafe@bizpay"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm inline-flex items-center gap-1.5 shrink-0"
                >
                  Pay <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <span>Quick demo shop:</span>
              <button
                type="button"
                onClick={() => navigate("/pay/BB-1001")}
                className="font-mono font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 px-2.5 py-1 rounded-lg hover:bg-teal-100"
              >
                Sunrise Cafe (BB-1001)
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
            <Volume2 className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Live Soundbox Alerts</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Merchants receive WebSocket payment alerts within 1 second with synthesized chime + English/Hindi voice announcement.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Fresher Internships</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Filter paid internships and fresher-friendly jobs by stipend range, duration, location, and skill-match score.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">One Business Account</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Sign up once to unlock your unique <code className="text-xs">BB-XXXX</code> code, UPI ID, printable QR poster, and hiring pipeline.
          </p>
        </div>
      </section>

      {featuredJobs.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Latest Opportunities</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Jobs and internships from verified local merchants
              </p>
            </div>
            <Link
              to="/jobs"
              className="text-sm font-semibold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1"
            >
              Browse all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {featuredJobs.map((job) => (
              <Link
                key={job.job_id}
                to={`/jobs/${job.job_id}`}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      {job.job_type}
                    </span>
                    {job.fresher_friendly && (
                      <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                        Fresher friendly
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">{job.title}</h3>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{job.company}</p>
                  <p className="text-sm font-bold text-teal-700 dark:text-teal-400">{job.salary_display}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {job.location}
                  </span>
                  <span>{job.experience}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!user && (
        <section className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Ready-to-use Seeded Demo Accounts
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Merchant: <code>shop@bb.com / shop123</code> &bull; Fresher Candidate:{" "}
              <code>ravi@bb.com / ravi123</code> &bull; Admin: <code>admin@bb.com / admin123</code>
            </p>
          </div>
          <Link
            to="/login"
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 hover:opacity-90 text-white text-sm font-semibold text-center shrink-0"
          >
            Go to Login
          </Link>
        </section>
      )}
    </div>
  );
}
