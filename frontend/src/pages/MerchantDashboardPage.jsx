import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  IndianRupee,
  PlusCircle,
  QrCode,
  TrendingUp,
  Users,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiRequest, formatCurrency, formatDateTime } from "../api";
import { ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

export default function MerchantDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    apiRequest("/merchant/dashboard")
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading merchant dashboard..." />;
  if (!data) return <ErrorBanner error={error || "Failed to load dashboard"} />;

  const { merchant } = data;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{merchant.business_name}</h1>
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              {merchant.payment_code}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {merchant.category} &bull; {merchant.address}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/merchant/qr"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
          >
            <QrCode className="w-4 h-4 text-emerald-600" />
            QR &amp; Poster
          </Link>
          <Link
            to="/merchant/jobs"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Post / Manage Jobs
          </Link>
        </div>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {/* 4 Stat Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Today&apos;s Payments</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {formatCurrency(data.today_payments_total)}
          </div>
          <div className="text-xs text-emerald-700 font-medium mt-1">
            {data.today_payments_count} payment{data.today_payments_count === 1 ? "" : "s"} today
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>All-Time Volume</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {formatCurrency(data.total_payments_sum)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Successful QR &amp; code checkouts</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Active Jobs</span>
            <Briefcase className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{data.active_jobs_count}</div>
          <Link to="/merchant/jobs" className="text-xs text-indigo-600 font-medium hover:underline mt-1 inline-block">
            Manage job listings &rarr;
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Total Applications</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{data.total_applications_count}</div>
          <Link
            to="/merchant/applications"
            className="text-xs text-indigo-600 font-medium hover:underline mt-1 inline-block"
          >
            Review applicants &rarr;
          </Link>
        </div>
      </div>

      {/* Bonus #3: 7-day bar chart of daily payment totals */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">7-Day Payment Totals</h2>
            <p className="text-xs text-slate-500">Daily simulated payment volume for {merchant.business_name}</p>
          </div>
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
              <Bar dataKey="total" fill="#10b981" radius={[8, 8, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Transactions & Recent Applications */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Recent Payments</h2>
            <Link to="/merchant/transactions" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          {data.recent_transactions.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No payments received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recent_transactions.map((tx) => (
                <div key={tx.transaction_id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{formatCurrency(tx.amount)}</div>
                    <div className="text-xs text-slate-500">
                      {tx.customer_ref || "Customer"} &bull; {formatDateTime(tx.created_at)}
                    </div>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={tx.status} />
                    {tx.receipt_number && (
                      <Link
                        to={`/receipts/${tx.receipt_number}`}
                        className="block text-[11px] font-mono text-indigo-600 hover:underline mt-1"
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

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Recent Job Applications</h2>
            <Link to="/merchant/applications" className="text-xs font-semibold text-indigo-600 hover:underline">
              Manage all
            </Link>
          </div>
          {data.recent_applications.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No applications received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recent_applications.map((app) => (
                <div key={app.application_id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{app.candidate_name}</div>
                    <div className="text-xs text-slate-500">
                      For {app.job?.title} &bull; {formatDateTime(app.applied_at)}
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
