import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Receipt, Search } from "lucide-react";
import { apiRequest, formatCurrency, formatDateTime } from "../api";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

export default function MerchantTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTransactions = async (q = "") => {
    setLoading(true);
    setError("");
    try {
      const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
      const data = await apiRequest(`/merchant/transactions${qs}`);
      setTransactions(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadTransactions(query);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Merchant Transactions</h1>
          <p className="text-sm text-slate-500">All customer payments received via your QR or shop code.</p>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search receipt, ref, customer..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            Search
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
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Reference</th>
                <th className="px-5 py-3.5">Customer Note</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((tx) => (
                <tr key={tx.transaction_id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{formatDateTime(tx.created_at)}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-800">{tx.payment_reference}</td>
                  <td className="px-5 py-3.5 text-slate-700">{tx.customer_ref || "—"}</td>
                  <td className="px-5 py-3.5 font-bold text-slate-900">{formatCurrency(tx.amount)}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={tx.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {tx.receipt_number ? (
                      <Link
                        to={`/receipts/${tx.receipt_number}`}
                        className="font-mono text-xs font-semibold text-indigo-600 hover:underline"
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
