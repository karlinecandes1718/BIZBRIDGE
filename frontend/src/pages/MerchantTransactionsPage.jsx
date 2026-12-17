import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Receipt, Search } from "lucide-react";
import { apiRequest, formatCurrency, formatDateTime } from "../api";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

export default function MerchantTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTransactions = async (q = query, st = statusFilter) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (st !== "All") params.set("status", st);
      const qs = params.toString();
      const data = await apiRequest(`/merchant/transactions${qs ? `?${qs}` : ""}`);
      setTransactions(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions("", "All");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadTransactions(query, statusFilter);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Merchant Transactions</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Search by payer, UTR, receipt number, or filter by payment status.
          </p>
        </div>
        <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              loadTransactions(query, e.target.value);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white text-sm"
          >
            <option value="All">All Statuses</option>
            <option value="Successful">Successful</option>
            <option value="Failed">Failed</option>
          </select>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="UTR, payer, receipt..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
          >
            Filter
          </button>
        </form>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {loading ? (
        <LoadingState message="Loading transactions..." />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No transactions found"
          description="Share your shop QR or code to start receiving instant simulated payments."
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Payer</th>
                <th className="px-5 py-3.5">Method &amp; UTR</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {transactions.map((tx) => (
                <tr key={tx.transaction_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {formatDateTime(tx.created_at)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900 dark:text-white">{tx.payer_name || "Customer"}</div>
                    <div className="text-xs text-slate-500">{tx.payer_upi_id || "—"}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">{tx.payment_method}</div>
                    <div className="font-mono text-xs text-slate-500">UTR {tx.utr_number}</div>
                  </td>
                  <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={tx.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {tx.receipt_number ? (
                      <Link
                        to={`/receipt/${tx.receipt_number}`}
                        className="font-mono text-xs font-semibold text-teal-600 hover:underline"
                      >
                        {tx.receipt_number}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
