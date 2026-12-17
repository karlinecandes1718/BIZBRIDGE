import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Building2, FileCheck2, IndianRupee, Receipt, Users } from "lucide-react";
import { apiRequest, formatCurrency } from "../api";
import { ErrorBanner, LoadingState } from "../components/UIStates";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    apiRequest("/admin/stats")
      .then(setStats)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading platform metrics..." />;
  if (!stats) return <ErrorBanner error={error || "Failed to load admin stats"} />;

  const cards = [
    { label: "Total Users", value: stats.total_users, icon: Users, to: "/admin/users", sub: `${stats.total_merchants} merchants • ${stats.total_candidates} candidates` },
    { label: "Active Jobs", value: `${stats.active_jobs} / ${stats.total_jobs}`, icon: Briefcase, to: "/admin/jobs", sub: "Active vs total listings" },
    { label: "Applications", value: stats.total_applications, icon: FileCheck2, to: "/admin/applications", sub: "Across all job postings" },
    { label: "Payment Volume", value: formatCurrency(stats.total_payment_volume), icon: IndianRupee, to: "/admin/transactions", sub: `${stats.total_transactions} total transactions` },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Admin Overview</h1>
        <p className="text-sm text-slate-500 mt-1">Platform-wide governance for users, jobs, applications, and QR transactions.</p>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className="bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-5 shadow-sm transition-all space-y-2"
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>{c.label}</span>
                <Icon className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{c.value}</div>
              <div className="text-xs text-slate-500">{c.sub}</div>
            </Link>
          );
        })}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/admin/users" className="bg-white border border-slate-200 rounded-2xl p-5 hover:bg-slate-50">
          <Building2 className="w-5 h-5 text-indigo-600 mb-2" />
          <div className="font-bold text-slate-900 text-sm">Manage Users</div>
          <p className="text-xs text-slate-500 mt-0.5">Suspend or restore accounts</p>
        </Link>
        <Link to="/admin/jobs" className="bg-white border border-slate-200 rounded-2xl p-5 hover:bg-slate-50">
          <Briefcase className="w-5 h-5 text-amber-600 mb-2" />
          <div className="font-bold text-slate-900 text-sm">Moderate Jobs</div>
          <p className="text-xs text-slate-500 mt-0.5">Inspect and remove job listings</p>
        </Link>
        <Link to="/admin/applications" className="bg-white border border-slate-200 rounded-2xl p-5 hover:bg-slate-50">
          <FileCheck2 className="w-5 h-5 text-emerald-600 mb-2" />
          <div className="font-bold text-slate-900 text-sm">View Applications</div>
          <p className="text-xs text-slate-500 mt-0.5">Audit recruitment activity</p>
        </Link>
        <Link to="/admin/transactions" className="bg-white border border-slate-200 rounded-2xl p-5 hover:bg-slate-50">
          <Receipt className="w-5 h-5 text-emerald-600 mb-2" />
          <div className="font-bold text-slate-900 text-sm">Audit Transactions</div>
          <p className="text-xs text-slate-500 mt-0.5">Monitor all simulated payments</p>
        </Link>
      </div>
    </div>
  );
}
