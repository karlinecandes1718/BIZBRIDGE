import React from "react";
import { Bell, CheckCircle2, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, formatDateTime } from "../api";

export default function LiveAlerts() {
  const { merchantAlerts, dismissMerchantAlert, candidateToasts, dismissCandidateToast } = useAuth();

  return (
    <>
      {/* Merchant Full-Width Green Payment Received Banner Stack */}
      {merchantAlerts.length > 0 && (
        <div className="no-print sticky top-16 z-50 px-4 pt-3 space-y-2 max-w-5xl mx-auto">
          {merchantAlerts.map((alert) => (
            <div
              key={alert.alertId}
              className="animate-slide-down bg-emerald-600 text-white rounded-2xl px-5 py-4 shadow-xl border border-emerald-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-white text-emerald-600 flex items-center justify-center shrink-0 animate-pop-tick">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-extrabold tracking-tight">
                    {formatCurrency(alert.amount)} received
                  </div>
                  <div className="text-xs sm:text-sm text-emerald-50">
                    From <span className="font-semibold text-white">{alert.payer_name || "Customer"}</span> &bull;{" "}
                    UTR <span className="font-mono font-semibold">{alert.utr}</span> &bull;{" "}
                    {formatDateTime(alert.time)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismissMerchantAlert(alert.alertId)}
                className="self-end sm:self-center p-1.5 rounded-lg bg-emerald-700/60 hover:bg-emerald-700 text-white"
                aria-label="Dismiss payment alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Candidate Live Application Status Toast Stack */}
      {candidateToasts.length > 0 && (
        <div className="no-print fixed bottom-5 right-5 z-50 space-y-2 max-w-sm w-full px-4 sm:px-0">
          {candidateToasts.map((toast) => (
            <div
              key={toast.toastId}
              className="animate-slide-down bg-slate-900 dark:bg-slate-800 text-white rounded-2xl p-4 shadow-xl border border-indigo-500/40 flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1 text-xs space-y-0.5">
                <div className="font-bold text-sm text-white">Application Status Update</div>
                <p className="text-slate-300">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissCandidateToast(toast.toastId)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
