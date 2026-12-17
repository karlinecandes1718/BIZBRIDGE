let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockSoundboxAudio() {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.03);
    return true;
  } catch {
    return false;
  }
}

export function playChaChing(volume = 0.8) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const vol = Math.max(0.05, Math.min(1, volume));

  // Two bright harmonic chime notes: B5 -> E6
  const notes = [
    { freq: 987.77, start: 0, dur: 0.16 },
    { freq: 1318.51, start: 0.11, dur: 0.38 },
    { freq: 1975.53, start: 0.12, dur: 0.25 },
  ];

  notes.forEach(({ freq, start, dur }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0.001, now + start);
    gain.gain.exponentialRampToValueAtTime(0.28 * vol, now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.02);
  });
}

export function playSoftChime(volume = 0.6) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(784, now);
  osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.12);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.2 * volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.38);
}

export function speakPaymentAlert(amount, lang = "en", volume = 0.9) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const rounded = Number(amount);
    const amountText = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
    const text =
      lang === "hi"
        ? `${amountText} रुपये प्राप्त हुए।`
        : `Payment received. ${amountText} rupees.`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === "hi" ? "hi-IN" : "en-IN";
    utter.rate = 1.02;
    utter.volume = Math.max(0.1, Math.min(1, volume));
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors
  }
}

export function requestBrowserNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
}

export function triggerBackgroundAlert(title, body) {
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    try {
      navigator.vibrate([120, 60, 120]);
    } catch {
      // ignore
    }
  }
  if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
    if (document.hidden) {
      try {
        new Notification(title, { body });
      } catch {
        // ignore
      }
    }
  }
}
