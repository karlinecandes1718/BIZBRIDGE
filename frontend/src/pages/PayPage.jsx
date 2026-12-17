import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  QrCode,
  ShieldAlert,
} from "lucide-react";
import { apiRequest, formatCurrency } from "../api";
import { ErrorBanner } from "../components/UIStates";

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function PayPage() {
  const { code: routeCode } = useParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1: lookup, 2: amount, 3: confirm
  const [rawCode, setRawCode] = useState(routeCode || "");
  const [merchant, setMerchant] = useState(null);
  const [amount, setAmount] = useState("");
  const [customerRef, setCustomerRef] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const lookupMerchant = async (codeToLookup) => {
    const trimmed = codeToLookup.trim();
    if (!trimmed) {
      setError("Please enter a merchant payment code or QR payload.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest(`/pay/lookup/${encodeURIComponent(trimmed)}`);
      setMerchant(data);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeCode) {
      setRawCode(routeCode);
      lookupMerchant(routeCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeCode]);

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    lookupMerchant(rawCode);
  };

  const handleAmountContinue = (e) => {
    e.preventDefault();
    setError("");
    const num = Number(amount);
    if (!num || num < 1 || num > 200000) {
      setError("Enter a valid amount between ₹1 and ₹2,00,000.");
      return;
    }
    setIdempotencyKey(createIdempotencyKey());
    setStep(3);
  };

  const handleConfirmPayment = async () => {
    if (!merchant) return;
    setLoading(true);
    setError("");
    try {
      const receipt = await apiRequest(`/pay/${encodeURIComponent(merchant.payment_code)}`, {
        method: "POST",
        body: JSON.stringify({
          amount: Number(amount),
          customer_ref: customerRef.trim() || null,
          idempotency_key: idempotencyKey,
        }),
      });
      navigate(`/receipts/${receipt.receipt_number}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto py-4 space-y-6">
      {/* Progress Steps */}
      <div className="flex items-center justify-between px-2">
        {[
          { num: 1, label: "Find Shop" },
          { num: 2, label: "Amount" },
          { num: 3, label: "Confirm" },
        ].map((s, idx) => (
          <React.Fragment key={s.num}>
            <div className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${
                  step >= s.num ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-500"
                }`}
              >
                {step > s.num ? <CheckCircle2 className="w-4 h-4" /> : s.num}
              </div>
              <span className={`text-xs font-semibold ${step >= s.num ? "text-slate-900" : "text-slate-400"}`}>
                {s.label}
              </span>
            </div>
            {idx < 2 && <div className={`flex-1 h-0.5 mx-3 ${step > s.num ? "bg-emerald-500" : "bg-slate-200"}`} />}
          </React.Fragment>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
        <ErrorBanner error={error} onDismiss={() => setError("")} />

        {step === 1 && (
          <form onSubmit={handleLookupSubmit} className="space-y-5">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                <QrCode className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Pay a BizBridge Shop</h1>
              <p className="text-sm text-slate-500">
                Enter the merchant&apos;s payment code or paste scanned QR text (<code className="text-xs">BIZBRIDGE:BB-1001</code>).
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Payment Code or QR Text</label>
              <input
                type="text"
                required
                value={rawCode}
                onChange={(e) => setRawCode(e.target.value)}
                placeholder="BB-1001 or BIZBRIDGE:BB-1001"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              {loading ? "Looking up shop..." : "Continue"}
            </button>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Quick test QR payload:</span>
              <button
                type="button"
                onClick={() => {
                  setRawCode("BIZBRIDGE:BB-1001");
                  lookupMerchant("BIZBRIDGE:BB-1001");
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-mono font-semibold text-slate-700"
              >
                BIZBRIDGE:BB-1001
              </button>
            </div>
          </form>
        )}

        {step === 2 && merchant && (
          <form onSubmit={handleAmountContinue} className="space-y-5">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-900 truncate">{merchant.business_name}</h2>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {merchant.payment_code}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{merchant.category} &bull; {merchant.address}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount (₹1 – ₹2,00,000)</label>
              <div className="relative">
                <span className="absolute left-4 top-3 text-slate-500 font-bold">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="200000"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-300 text-lg font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* Bonus #5: Quick-amount chips */}
              <div className="flex gap-2 mt-2.5">
                {[50, 100, 500].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setAmount(String(chip))}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      Number(amount) === chip
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    + ₹{chip}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Note / Customer Reference (optional)
              </label>
              <input
                type="text"
                value={customerRef}
                onChange={(e) => setCustomerRef(e.target.value)}
                placeholder="e.g. Table 4, Coffee order, Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError("");
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" /> Change
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                Review &amp; Confirm <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {step === 3 && merchant && (
          <div className="space-y-5">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-amber-900 text-xs">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <span className="font-bold">Simulated payment, no real money moves.</span>{" "}
                This checkout records a demo transaction and generates an instant digital receipt.
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Paying To</span>
                <span className="font-bold text-slate-900">{merchant.business_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Merchant Code</span>
                <span className="font-mono font-semibold text-slate-800">{merchant.payment_code}</span>
              </div>
              {customerRef && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference</span>
                  <span className="font-medium text-slate-800">{customerRef}</span>
                </div>
              )}
              <div className="pt-3 border-t border-slate-100 flex justify-between items-baseline">
                <span className="font-semibold text-slate-700">Total Amount</span>
                <span className="text-2xl font-extrabold text-emerald-700">{formatCurrency(amount)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep(2);
                  setError("");
                }}
                disabled={loading}
                className="px-4 py-3 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmPayment}
                disabled={loading}
                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {loading ? "Processing..." : `Pay ${formatCurrency(amount)} Now`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
