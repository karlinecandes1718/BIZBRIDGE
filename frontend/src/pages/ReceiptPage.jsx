import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Briefcase, GraduationCap, MapPin, Printer, Share2 } from "lucide-react";
import { apiRequest, formatCurrency, formatDateTime, whatsappShareUrl } from "../api";
import { ErrorBanner, LoadingState } from "../components/UIStates";

export default function ReceiptPage() {
  const { receiptNumber } = useParams();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    apiRequest(`/receipts/${encodeURIComponent(receiptNumber)}`)
      .then(setReceipt)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [receiptNumber]);

  if (loading) return <LoadingState message="Loading payment receipt..." />;

  if (!receipt) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ErrorBanner error={error || "Receipt not found"} />
        <Link to="/pay" className="text-sm font-semibold text-teal-600">
          &larr; Make a new payment
        </Link>
      </div>
    );
  }

  const shareText = `BizBridge Payment Receipt ${receipt.receipt_number}: Paid ${formatCurrency(
    receipt.amount
  )} to ${receipt.merchant.business_name} (UTR: ${receipt.utr_number}). View receipt: ${window.location.href}`;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-pop-tick">
            <svg
              className="w-9 h-9"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path className="animate-tick-stroke" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-600">Payment Successful</div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{formatCurrency(receipt.amount)}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Paid to <span className="font-semibold text-slate-900 dark:text-white">{receipt.merchant.business_name}</span>
          </p>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Receipt Number</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">{receipt.receipt_number}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">UTR Number</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">{receipt.utr_number}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Transaction ID</span>
            <span className="font-mono text-slate-700 dark:text-slate-300">{receipt.payment_reference}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payer</span>
            <span className="text-slate-800 dark:text-slate-200">
              {receipt.payer_name || "Customer"} {receipt.payer_upi_id ? `(${receipt.payer_upi_id})` : ""}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Method &amp; Status</span>
            <span className="font-semibold text-emerald-600">
              {receipt.payment_method} &bull; {receipt.status}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Date &amp; Time</span>
            <span className="text-slate-800 dark:text-slate-200">{formatDateTime(receipt.generated_at)}</span>
          </div>
        </div>

        <div className="no-print text-center text-[11px] text-slate-400">
          Demo mode: no real money is transferred
        </div>

        <div className="no-print flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold"
          >
            <Printer className="w-4 h-4" />
            Download / Print PDF
          </button>
          <a
            href={whatsappShareUrl(shareText)}
            target="_blank"
            rel="noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            <Share2 className="w-4 h-4" />
            Share on WhatsApp
          </a>
        </div>
      </div>

      {/* This business is hiring banner */}
      {receipt.active_jobs && receipt.active_jobs.length > 0 && (
        <div className="no-print bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-950/40 dark:to-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                This business is hiring! ({receipt.active_jobs.length} open role{receipt.active_jobs.length > 1 ? "s" : ""})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Jobs &amp; internships at {receipt.merchant.business_name}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {receipt.active_jobs.map((job) => (
              <Link
                key={job.job_id}
                to={`/jobs/${job.job_id}`}
                className="block bg-white dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 hover:border-indigo-400 rounded-xl p-3.5 transition-all"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">{job.title}</span>
                      {job.job_type === "Internship" && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                          <GraduationCap className="w-3 h-3" /> Internship
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {job.location}
                      </span>
                      <span>&bull;</span>
                      <span className="font-semibold text-teal-700 dark:text-teal-400">{job.salary_display}</span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 shrink-0">
                    Apply <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="no-print text-center">
        <Link to="/pay" className="text-sm font-semibold text-teal-600 hover:underline">
          Make another payment &rarr;
        </Link>
      </div>
    </div>
  );
}
