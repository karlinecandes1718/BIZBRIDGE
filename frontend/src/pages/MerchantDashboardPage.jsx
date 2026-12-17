import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  IndianRupee,
  PlusCircle,
  QrCode,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiRequest, formatCurrency, formatDateTime } from "../api";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";
import { playChaChing, speakPaymentAlert } from "../utils/soundbox";

export default function MerchantDashboardPage() {
  const {
    wsStatus,
    soundEnabled,
    enableSoundbox,
    muted,
    toggleMute,
    volume,
    setVolume,
    voiceLang,
    setVoiceLang,
    latestPaymentEvent,
  } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pulseCounter, setPulseCounter] = useState(false);

  const fetchDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiRequest("/merchant/dashboard");
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard(false);
  }, [fetchDashboard]);

  // Instant live refresh when WebSocket receives a payment
  useEffect(() => {
    if (!latestPaymentEvent) return;
    setPulseCounter(true);
    fetchDashboard(true);
    const t = setTimeout(() => setPulseCounter(false), 1800);
    return () => clearTimeout(t);
  }, [latestPaymentEvent, fetchDashboard]);

  if (loading) return <LoadingState message="Loading merchant dashboard..." />;
  if (!data) return <ErrorBanner error={error || "Failed to load dashboard"} />;

  const { merchant } = data;

  return (
    <div className="space-y-6">
      {/* Header + Live Soundbox Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {merchant.business_name}
            </h1>
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 border border-teal-200">
              {merchant.payment_code}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                wsStatus === "live"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  wsStatus === "live" ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                }`}
              />
              {wsStatus === "live" ? "Live Updates On" : "Reconnecting (5s poll)"}
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {merchant.upi_id} &bull; {merchant.category} &bull; {merchant.address}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/merchant/qr"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-200 text-sm font-semibold"
          >
            <QrCode className="w-4 h-4 text-teal-600" />
            QR &amp; Poster
          </Link>
          <Link
            to="/merchant/jobs"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Post Job / Internship
          </Link>
        </div>
      </div>

      {/* Soundbox Control Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {!soundEnabled ? (
            <button
              type="button"
              onClick={enableSoundbox}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md animate-pulse"
            >
              <Volume2 className="w-4 h-4" />
              Turn on payment sound
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleMute}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border ${
                muted
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {muted ? "Sound Muted" : "Soundbox Active"}
            </button>
          )}

          <div
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              pulseCounter
                ? "bg-emerald-600 text-white scale-105 shadow-md"
                : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            }`}
          >
            Today: {formatCurrency(data.today_payments_total)} ({data.today_payments_count} payment
            {data.today_payments_count === 1 ? "" : "s"})
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-semibold">Voice:</span>
            <select
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white font-semibold"
            >
              <option value="en">English (en-IN)</option>
              <option value="hi">Hindi (hi-IN)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-semibold">Vol:</span>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.1"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-20 accent-emerald-600"
            />
          </div>

          <button
            type="button"
            onClick={async () => {
              if (!soundEnabled) {
                await enableSoundbox();
                setTimeout(() => speakPaymentAlert(250, voiceLang, volume), 320);
              } else {
                await playChaChing(volume);
                setTimeout(() => speakPaymentAlert(250, voiceLang, volume), 320);
              }
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200"
          >
            Test Sound
          </button>
        </div>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {/* 4 Stat Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm transition-all ${
            pulseCounter ? "border-emerald-500 ring-2 ring-emerald-200" : "border-slate-200 dark:border-slate-800"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Today&apos;s Payments</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.today_payments_total)}
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-1">
            {data.today_payments_count} successful today
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>All-Time Volume</span>
            <TrendingUp className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.total_payments_sum)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Excludes failed attempts</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Active Postings</span>
            <Briefcase className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {data.active_jobs_count}
          </div>
          <Link to="/merchant/jobs" className="text-xs text-teal-600 font-medium hover:underline mt-1 inline-block">
            Manage jobs &amp; internships &rarr;
          </Link>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Total Applications</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {data.total_applications_count}
          </div>
          <Link
            to="/merchant/applications"
            className="text-xs text-teal-600 font-medium hover:underline mt-1 inline-block"
          >
            Review applicants &rarr;
          </Link>
        </div>
      </div>

      {/* 7-day Bar Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">7-Day Payment Totals (Live)</h2>
          <p className="text-xs text-slate-500">Successful daily payment volume for {merchant.business_name}</p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.seven_day_totals} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(value) => [formatCurrency(value), "Total"]}
                contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
              />
              <Bar dataKey="total" fill="#0d9488" radius={[8, 8, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Transactions & Recent Applications */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Recent Payments</h2>
            <Link to="/merchant/transactions" className="text-xs font-semibold text-teal-600 hover:underline">
              View all
            </Link>
          </div>
          {data.recent_transactions.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No payments received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recent_transactions.map((tx) => (
                <div key={tx.transaction_id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(tx.amount)}{" "}
                      <span className="text-xs font-normal text-slate-500">via {tx.payment_method}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {tx.payer_name || "Customer"} &bull; UTR <span className="font-mono">{tx.utr_number}</span> &bull;{" "}
                      {formatDateTime(tx.created_at)}
                    </div>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={tx.status} />
                    {tx.receipt_number && (
                      <Link
                        to={`/receipt/${tx.receipt_number}`}
                        className="block text-[11px] font-mono text-teal-600 hover:underline mt-1"
                      >
                        {tx.receipt_number}
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Recent Applications</h2>
            <Link to="/merchant/applications" className="text-xs font-semibold text-teal-600 hover:underline">
              Manage all
            </Link>
          </div>
          {data.recent_applications.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No applications received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recent_applications.map((app) => (
                <div key={app.application_id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">{app.candidate_name}</div>
                    <div className="text-xs text-slate-500">
                      {app.job?.title} &bull; {formatDateTime(app.applied_at)}
                    </div>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
