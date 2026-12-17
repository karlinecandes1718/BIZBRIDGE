import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CreditCard,
  Delete,
  Download,
  Loader2,
  Lock,
  QrCode,
  RotateCcw,
  Share2,
  Smartphone,
  XCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { apiRequest, formatCurrency, whatsappShareUrl } from "../api";
import { ErrorBanner } from "../components/UIStates";
import { playChaChing, unlockSoundboxAudio } from "../utils/soundbox";

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function luhnCheck(val) {
  const digits = val.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  if (digits === "4000000000000002") return true; // Test failure card
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = parseInt(digits[digits.length - 1 - i], 10);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

const UPI_APPS = [
  { id: "GPay", name: "Google Pay", color: "bg-blue-600" },
  { id: "PhonePe", name: "PhonePe", color: "bg-purple-600" },
  { id: "Paytm", name: "Paytm", color: "bg-sky-500" },
  { id: "BHIM", name: "BHIM UPI", color: "bg-orange-500" },
];

export default function PayPage() {
  const { code: routeCode } = useParams();
  const navigate = useNavigate();

  // Steps: 1=Lookup, 2=Amount, 3=Method, 4=PIN/Processing, 5=Result (Success/Failed)
  const [step, setStep] = useState(1);
  const [rawCode, setRawCode] = useState(routeCode || "");
  const [demoMerchants, setDemoMerchants] = useState([]);
  const [merchant, setMerchant] = useState(null);

  const [amount, setAmount] = useState("");
  const [payerName, setPayerName] = useState("");
  const [payerUpiId, setPayerUpiId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [upiApp, setUpiApp] = useState("GPay");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvv, setCardCvv] = useState("123");

  const [pin, setPin] = useState("");
  const [processing, setProcessing] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());
  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/pay/demo-merchants")
      .then(setDemoMerchants)
      .catch(() => {});
  }, []);

  const lookupMerchant = async (codeToLookup) => {
    const trimmed = codeToLookup.trim();
    if (!trimmed) {
      setError("Please enter a shop code, QR payload, or UPI ID.");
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

  const handleMethodContinue = (e) => {
    e.preventDefault();
    setError("");
    if (paymentMethod === "Card" && !luhnCheck(cardNumber)) {
      setError("Invalid card number. Try 4532 1111 2222 3333 (success) or 4000 0000 0000 0002 (fail test).");
      return;
    }
    setPin("");
    setStep(4);
  };

  const appendDigit = (d) => {
    if (processing || pin.length >= 6) return;
    setPin((p) => p + d);
  };

  const submitPinPayment = async () => {
    if (pin.length < 4) {
      setError("Enter at least a 4 or 6-digit demo PIN.");
      return;
    }
    unlockSoundboxAudio();
    setError("");
    setProcessing(true);

    // Realistic 1.6s secure processing pause
    await new Promise((r) => setTimeout(r, 1600));

    try {
      const res = await apiRequest(`/pay/${encodeURIComponent(merchant.payment_code)}`, {
        method: "POST",
        body: JSON.stringify({
          amount: Number(amount),
          payer_name: payerName.trim() || "Customer",
          payer_upi_id: payerUpiId.trim() || undefined,
          payment_method: paymentMethod,
          upi_app: paymentMethod === "UPI" ? upiApp : undefined,
          card_number: paymentMethod === "Card" ? cardNumber : undefined,
          idempotency_key: idempotencyKey,
        }),
      });
      setResult(res);
      setStep(5);
      if (res.status === "Successful") {
        playChaChing(0.6);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const startFresh = () => {
    setResult(null);
    setAmount("");
    setPin("");
    setIdempotencyKey(createIdempotencyKey());
    setStep(merchant ? 2 : 1);
  };

  return (
    <div className="max-w-lg mx-auto py-2 space-y-5">
      {/* Unobtrusive Demo Label */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
        <span>BizBridge Instant Checkout</span>
        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
          Demo mode: no real money is transferred
        </span>
      </div>

      {/* Stepper */}
      {step < 5 && (
        <div className="flex items-center justify-between px-2">
          {["Shop", "Amount", "Method", "PIN"].map((label, i) => {
            const num = i + 1;
            return (
              <React.Fragment key={label}>
                <div className="flex items-center gap-1.5">
                  <div
                    className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${
                      step >= num
                        ? "bg-teal-600 text-white"
                        : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                    }`}
                  >
                    {num}
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      step >= num ? "text-slate-900 dark:text-white" : "text-slate-400"
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {i < 3 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 ${
                      step > num ? "bg-teal-500" : "bg-slate-200 dark:bg-slate-800"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-sm space-y-5">
        <ErrorBanner error={error} onDismiss={() => setError("")} />

        {/* STEP 1: Shop Lookup / QR Tap */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 flex items-center justify-center mx-auto">
                <QrCode className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Scan QR or Enter Shop Code</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter a code like <code>BB-1001</code>, QR text <code>BIZBRIDGE:BB-1001</code>, or UPI ID{" "}
                <code>sunrisecafe@bizpay</code>.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                lookupMerchant(rawCode);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                value={rawCode}
                onChange={(e) => setRawCode(e.target.value)}
                placeholder="BB-1001 or BIZBRIDGE:BB-1001"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm font-mono focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                {loading ? "Finding merchant..." : "Proceed to Pay"}
              </button>
            </form>

            {/* Demo QR Tap Cards so judges/customers can tap any shop QR directly */}
            {demoMerchants.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Demo Shop QRs (Tap to Pay)
                </p>
                <div className="grid gap-2.5">
                  {demoMerchants.map((m) => (
                    <button
                      key={m.merchant_id}
                      type="button"
                      onClick={() => {
                        setMerchant(m);
                        setStep(2);
                      }}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-teal-400 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 text-left transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 bg-white rounded-lg border border-slate-200 shrink-0">
                          <QRCodeSVG value={`BIZBRIDGE:${m.payment_code}`} size={42} />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 dark:text-white">
                            {m.business_name}
                            <BadgeCheck className="w-4 h-4 text-teal-600" />
                          </div>
                          <div className="text-xs text-slate-500 font-mono">
                            {m.payment_code} &bull; {m.upi_id}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-teal-600 shrink-0">Scan &rarr;</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Amount Screen */}
        {step === 2 && merchant && (
          <form onSubmit={handleAmountContinue} className="space-y-5">
            <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-bold text-slate-900 dark:text-white truncate">{merchant.business_name}</h2>
                  <BadgeCheck className="w-4 h-4 text-teal-600 shrink-0" title="Verified Merchant" />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {merchant.upi_id} &bull; {merchant.category}
                </p>
              </div>
              <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200">
                {merchant.payment_code}
              </span>
            </div>

            <div className="text-center space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Enter Amount
              </label>
              <div className="inline-flex items-center justify-center border-b-2 border-teal-500 pb-1 px-4">
                <span className="text-3xl font-bold text-slate-400 mr-1">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="200000"
                  required
                  autoFocus
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-44 text-center text-4xl font-extrabold text-slate-900 dark:text-white bg-transparent focus:outline-none"
                />
              </div>

              <div className="flex justify-center gap-2 pt-2">
                {[50, 100, 500].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setAmount(String(chip))}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      Number(amount) === chip
                        ? "bg-teal-600 text-white border-teal-600"
                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    ₹{chip}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">
                Tip: amounts ending in <code>.99</code> (e.g. <code>100.99</code>) simulate a declined payment.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                placeholder="Your Name (e.g. Ravi)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
              />
              <input
                type="text"
                value={payerUpiId}
                onChange={(e) => setPayerUpiId(e.target.value)}
                placeholder="Your UPI ID (optional)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError("");
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" /> Shop
              </button>
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                Choose Payment Method <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Payment Method (UPI Apps or Card) */}
        {step === 3 && merchant && (
          <form onSubmit={handleMethodContinue} className="space-y-5">
            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 rounded-xl px-4 py-3 text-sm">
              <span className="text-slate-500 dark:text-slate-400">Paying {merchant.business_name}</span>
              <span className="font-extrabold text-lg text-slate-900 dark:text-white">{formatCurrency(amount)}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentMethod("UPI")}
                className={`p-3 rounded-xl border-2 text-sm font-bold flex items-center justify-center gap-2 ${
                  paymentMethod === "UPI"
                    ? "border-teal-600 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Smartphone className="w-4 h-4" /> UPI Apps
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("Card")}
                className={`p-3 rounded-xl border-2 text-sm font-bold flex items-center justify-center gap-2 ${
                  paymentMethod === "Card"
                    ? "border-teal-600 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                <CreditCard className="w-4 h-4" /> Debit / Credit Card
              </button>
            </div>

            {paymentMethod === "UPI" ? (
              <div className="grid grid-cols-2 gap-3">
                {UPI_APPS.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => setUpiApp(app.id)}
                    className={`p-3.5 rounded-2xl border-2 flex items-center gap-3 text-left transition-all ${
                      upiApp === app.id
                        ? "border-teal-600 bg-teal-50/50 dark:bg-teal-950/30"
                        : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl ${app.color} text-white font-extrabold text-xs flex items-center justify-center`}
                    >
                      {app.id.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">{app.name}</div>
                      <div className="text-[11px] text-slate-400">Instant UPI</div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Card Number (Luhn validated)
                  </label>
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4532 1111 2222 3333"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm font-mono"
                  />
                  <div className="flex gap-2 mt-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setCardNumber("4532 1111 2222 3333")}
                      className="text-teal-600 hover:underline font-medium"
                    >
                      Use valid card
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setCardNumber("4000 0000 0000 0002")}
                      className="text-rose-600 hover:underline font-medium"
                    >
                      Use decline test card
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="MM/YY"
                    className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm font-mono"
                  />
                  <input
                    type="password"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    placeholder="CVV"
                    className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white text-sm font-mono"
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                Pay {formatCurrency(amount)} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: Mock UPI PIN Pad / Processing */}
        {step === 4 && (
          <div className="space-y-5 text-center">
            {processing ? (
              <div className="py-12 space-y-4">
                <Loader2 className="w-12 h-12 animate-spin text-teal-600 mx-auto" />
                <div className="font-bold text-lg text-slate-900 dark:text-white">
                  Securely processing {formatCurrency(amount)}...
                </div>
                <p className="text-xs text-slate-500">
                  Connecting to {paymentMethod === "UPI" ? upiApp : "Card Gateway"} for {merchant.business_name}
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Lock className="w-3.5 h-3.5 text-teal-600" />
                    Enter 6-Digit {paymentMethod === "UPI" ? `${upiApp} UPI PIN` : "Card OTP/PIN"}
                  </div>
                  <div className="text-sm text-slate-500">
                    Paying <strong className="text-slate-900 dark:text-white">{formatCurrency(amount)}</strong> to{" "}
                    {merchant.business_name}
                  </div>
                </div>

                {/* Masked PIN dots */}
                <div className="flex justify-center gap-3 py-2">
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <div
                      key={idx}
                      className={`w-4 h-4 rounded-full border-2 transition-all ${
                        idx < pin.length
                          ? "bg-teal-600 border-teal-600 scale-110"
                          : "border-slate-300 dark:border-slate-600"
                      }`}
                    />
                  ))}
                </div>

                {/* Numeric Keypad */}
                <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((key, idx) => {
                    if (key === "") return <div key={idx} />;
                    if (key === "del") {
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPin((p) => p.slice(0, -1))}
                          className="py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 flex items-center justify-center text-slate-700 dark:text-slate-200"
                        >
                          <Delete className="w-5 h-5" />
                        </button>
                      );
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => appendDigit(key)}
                        className="py-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-lg font-bold text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
                      >
                        {key}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={submitPinPayment}
                    className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
                  >
                    Confirm &amp; Pay (Any PIN)
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* STEP 5: Success / Failure Result Screen */}
        {step === 5 && result && (
          result.status === "Failed" ? (
            <div className="text-center space-y-5 py-4">
              <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto animate-pop-tick">
                <XCircle className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-rose-600">Payment Failed</div>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {formatCurrency(result.amount)} Could Not Be Processed
                </h2>
                <p className="text-sm text-slate-500">{result.failure_reason || "Transaction declined. Try again."}</p>
              </div>
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800">
                Ref: <span className="font-mono">{result.payment_reference}</span> &bull; Recorded as Failed (not counted in merchant totals)
              </div>
              <button
                type="button"
                onClick={startFresh}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> Try Again
              </button>
            </div>
          ) : (
            <div className="relative overflow-hidden text-center space-y-5 py-2">
              {/* Confetti Burst */}
              <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around">
                {["bg-emerald-400", "bg-teal-500", "bg-amber-400", "bg-indigo-500", "bg-rose-400", "bg-sky-400"].map(
                  (c, idx) => (
                    <span
                      key={idx}
                      style={{ animationDelay: `${idx * 80}ms` }}
                      className={`w-2.5 h-2.5 rounded-sm ${c} animate-confetti`}
                    />
                  )
                )}
              </div>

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

              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-600">Payment Successful</div>
                <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {formatCurrency(result.amount)}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Paid to <strong>{result.merchant.business_name}</strong>
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 text-xs space-y-2 text-left">
                <div className="flex justify-between">
                  <span className="text-slate-500">UTR Number</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{result.utr_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Receipt No</span>
                  <span className="font-mono font-bold text-teal-700 dark:text-teal-300">{result.receipt_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Method</span>
                  <span className="text-slate-800 dark:text-slate-200">{result.payment_method}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate(`/receipt/${result.receipt_number}`)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> View / Download Receipt
                </button>
                <a
                  href={whatsappShareUrl(
                    `Paid ${formatCurrency(result.amount)} to ${result.merchant.business_name} (UTR: ${result.utr_number}). Receipt: ${window.location.origin}/receipt/${result.receipt_number}`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-4 h-4" /> Share on WhatsApp
                </a>
              </div>

              {result.active_jobs && result.active_jobs.length > 0 && (
                <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-xl p-3 text-left flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-indigo-900 dark:text-indigo-200 inline-flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5" /> This business is hiring!
                    </span>
                    <div className="text-indigo-700 dark:text-indigo-300">
                      {result.active_jobs.length} open role{result.active_jobs.length > 1 ? "s" : ""}
                    </div>
                  </div>
                  <Link
                    to={`/receipt/${result.receipt_number}`}
                    className="text-xs font-bold text-indigo-700 dark:text-indigo-300 underline shrink-0"
                  >
                    See Jobs &rarr;
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={startFresh}
                className="text-xs font-semibold text-teal-600 hover:underline"
              >
                Make another payment &rarr;
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
