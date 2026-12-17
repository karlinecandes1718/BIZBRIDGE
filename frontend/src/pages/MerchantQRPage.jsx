import React, { useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Download, ExternalLink, Printer, QrCode } from "lucide-react";
import { fetchAuthorizedBlob } from "../api";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner } from "../components/UIStates";

export default function MerchantQRPage() {
  const { user } = useAuth();
  const merchant = user?.merchant;
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  if (!merchant) {
    return <ErrorBanner error="Merchant profile not found." />;
  }

  const qrPayload = merchant.qr_text || `BIZBRIDGE:${merchant.payment_code}`;
  const payLink = `${window.location.origin}/pay/${merchant.payment_code}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy to clipboard.");
    }
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    setError("");
    try {
      const blob = await fetchAuthorizedBlob("/merchant/qr");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bizbridge-${merchant.payment_code}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Merchant Payment QR</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Print this counter poster or share your shop code / UPI ID with customers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
          >
            <Download className="w-4 h-4" />
            {downloading ? "Downloading..." : "Download PNG"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-200 text-sm font-semibold"
          >
            <Printer className="w-4 h-4" />
            Print Poster
          </button>
        </div>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError("")} />

      <div className="bg-white border-2 border-slate-900 rounded-3xl overflow-hidden shadow-lg max-w-md mx-auto text-slate-900">
        <div className="bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-5 text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest opacity-90">
            <QrCode className="w-4 h-4" /> BizBridge Pay
          </div>
          <h2 className="text-2xl font-extrabold">{merchant.business_name}</h2>
          <p className="text-xs opacity-90">
            {merchant.category} &bull; {merchant.address}
          </p>
        </div>

        <div className="p-8 flex flex-col items-center space-y-5 bg-white">
          <div className="text-sm font-bold uppercase tracking-widest text-slate-700">Scan to Pay</div>

          <div className="p-4 rounded-2xl border-2 border-slate-200 bg-white shadow-inner">
            <QRCodeSVG value={qrPayload} size={220} level="M" includeMargin />
          </div>

          <div className="text-center space-y-1">
            <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Shop Code</div>
            <div className="font-mono text-2xl font-extrabold tracking-wider text-slate-900 bg-slate-100 px-4 py-1.5 rounded-xl border border-slate-200">
              {merchant.payment_code}
            </div>
            <div className="text-xs font-medium text-slate-600 pt-1">
              UPI ID: <span className="font-mono font-semibold text-teal-700">{merchant.upi_id}</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 text-center text-xs text-slate-500">
          Pay online at <span className="font-medium text-slate-700">{payLink}</span>
        </div>
      </div>

      <div className="no-print max-w-md mx-auto flex flex-wrap gap-3 justify-center">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied QR Text!" : "Copy QR Payload"}
        </button>
        <Link
          to={`/pay/${merchant.payment_code}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold"
        >
          Open Customer Checkout <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
