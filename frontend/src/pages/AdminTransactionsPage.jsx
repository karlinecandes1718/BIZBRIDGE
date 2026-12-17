import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, formatCurrency, formatDateTime } from "../api";
import { EmptyState, ErrorBanner, LoadingState } from "../components/UIStates";
import StatusBadge from "../components/StatusBadge";

export default function AdminTransactionsPage() {
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    apiRequest("/admin/transactions")
      .then(setTxs)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading transactions..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">All Transactions</h1>
        <p className="text-sm text-slate-500">Platform-wide simulated QR payment ledger.</p>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      {txs.length === 0 ? (
        <EmptyState title="No transactions recorded yet" />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Merchant</th>
                <th className="px-5 py-3.5">Reference</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {txs.map((tx) => (
                <tr key={tx.transaction_id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {formatDateTime(tx.created_at)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{tx.business_name}</div>
                    <div className="text-xs font-mono text-slate-500">{tx.payment_code}</div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{tx.payment_reference}</td>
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
