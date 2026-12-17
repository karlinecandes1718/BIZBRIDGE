import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiRequest, getToken, setToken } from "../api";
import {
  playChaChing,
  playSoftChime,
  requestBrowserNotificationPermission,
  speakPaymentAlert,
  triggerBackgroundAlert,
  unlockSoundboxAudio,
} from "../utils/soundbox";

const AuthContext = createContext(null);

function getWsUrl(path, token) {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && envUrl.startsWith("http")) {
    const wsBase = envUrl.replace(/^http/, "ws");
    return `${wsBase}${path}?token=${encodeURIComponent(token)}`;
  }
  // Connect via Vite dev proxy /ws or direct localhost:8000
  const host = window.location.hostname === "localhost" ? "127.0.0.1:8000" : `${window.location.hostname}:8000`;
  return `${proto}//${host}${path}?token=${encodeURIComponent(token)}`;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Dark Mode
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("bizbridge_dark") === "1");
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("bizbridge_dark", darkMode ? "1" : "0");
  }, [darkMode]);

  // Soundbox Settings (Merchant)
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem("bb_sound_enabled") === "1");
  const [muted, setMuted] = useState(() => localStorage.getItem("bb_sound_muted") === "1");
  const [volume, setVolume] = useState(() => Number(localStorage.getItem("bb_sound_vol") || "0.85"));
  const [voiceLang, setVoiceLang] = useState(() => localStorage.getItem("bb_voice_lang") || "en");

  const soundPrefsRef = useRef({ soundEnabled, muted, volume, voiceLang });
  useEffect(() => {
    soundPrefsRef.current = { soundEnabled, muted, volume, voiceLang };
    localStorage.setItem("bb_sound_enabled", soundEnabled ? "1" : "0");
    localStorage.setItem("bb_sound_muted", muted ? "1" : "0");
    localStorage.setItem("bb_sound_vol", String(volume));
    localStorage.setItem("bb_voice_lang", voiceLang);
  }, [soundEnabled, muted, volume, voiceLang]);

  // If sound was previously enabled, automatically resume AudioContext on first interaction after page reload
  useEffect(() => {
    if (!soundEnabled) return;
    const resumeOnGesture = () => {
      unlockSoundboxAudio();
      window.removeEventListener("pointerdown", resumeOnGesture);
      window.removeEventListener("keydown", resumeOnGesture);
    };
    window.addEventListener("pointerdown", resumeOnGesture, { passive: true });
    window.addEventListener("keydown", resumeOnGesture, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", resumeOnGesture);
      window.removeEventListener("keydown", resumeOnGesture);
    };
  }, [soundEnabled]);

  const enableSoundbox = async () => {
    await unlockSoundboxAudio();
    requestBrowserNotificationPermission();
    setSoundEnabled(true);
    setMuted(false);
    await playChaChing(volume);
  };

  // Real-time Merchant Alerts & Candidate Notifications
  const [wsStatus, setWsStatus] = useState("disconnected"); // live | reconnecting | disconnected
  const [merchantAlerts, setMerchantAlerts] = useState([]);
  const [latestPaymentEvent, setLatestPaymentEvent] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [candidateToasts, setCandidateToasts] = useState([]);
  const seenTxIdsRef = useRef(new Set());

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const me = await apiRequest("/auth/me");
      setUser(me);
      return me;
    } catch {
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const refreshNotifications = useCallback(async () => {
    if (!getToken()) return;
    try {
      const data = await apiRequest("/notifications");
      setNotifications(data);
    } catch {
      // ignore
    }
  }, []);

  const markNotificationRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((prev) =>
        prev.map((n) => (n.notification_id === id ? { ...n, is_read: true } : n))
      );
    } catch {
      // ignore
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await apiRequest("/notifications/read-all", { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const dismissMerchantAlert = (alertId) => {
    setMerchantAlerts((prev) => prev.filter((a) => a.alertId !== alertId));
  };

  const handleIncomingPayment = useCallback((evt) => {
    if (evt.transaction_id && seenTxIdsRef.current.has(evt.transaction_id)) {
      return;
    }
    if (evt.transaction_id) {
      seenTxIdsRef.current.add(evt.transaction_id);
    }
    const alertId = `${evt.transaction_id || Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setMerchantAlerts((prev) => [{ ...evt, alertId }, ...prev].slice(0, 4));
    setLatestPaymentEvent({ ...evt, _ts: Date.now() });

    const { soundEnabled: enabled, muted: isMuted, volume: vol, voiceLang: lang } = soundPrefsRef.current;
    if (enabled && !isMuted) {
      playChaChing(vol);
      setTimeout(() => speakPaymentAlert(evt.amount, lang, vol), 320);
    }
    triggerBackgroundAlert(
      `₹${evt.amount} received`,
      `From ${evt.payer_name || "Customer"} • UTR ${evt.utr}`
    );

    setTimeout(() => {
      setMerchantAlerts((prev) => prev.filter((a) => a.alertId !== alertId));
    }, 6000);
  }, []);

  // WebSocket + Polling Fallback for Merchant & Candidate
  useEffect(() => {
    if (!user || (user.role !== "merchant" && user.role !== "candidate")) {
      setWsStatus("disconnected");
      return;
    }
    const token = getToken();
    if (!token) return;

    if (user.role === "candidate") {
      refreshNotifications();
    }

    let ws = null;
    let closedByCleanup = false;
    let retryMs = 1500;
    let reconnectTimer = null;
    let pingTimer = null;
    let pollTimer = null;
    let lastKnownTxId = null;

    const startPollingFallback = () => {
      if (pollTimer) return;
      pollTimer = setInterval(async () => {
        if (user.role === "merchant") {
          try {
            const dash = await apiRequest("/merchant/dashboard");
            const newest = dash.recent_transactions?.[0];
            if (newest && newest.status === "Successful") {
              if (lastKnownTxId === null) {
                lastKnownTxId = newest.transaction_id;
                seenTxIdsRef.current.add(newest.transaction_id);
              } else if (newest.transaction_id > lastKnownTxId) {
                lastKnownTxId = newest.transaction_id;
                handleIncomingPayment({
                  type: "payment_received",
                  transaction_id: newest.transaction_id,
                  amount: newest.amount,
                  payer_name: newest.payer_name,
                  utr: newest.utr_number,
                  time: newest.created_at,
                  today_total: dash.today_payments_total,
                  today_count: dash.today_payments_count,
                });
              }
            }
          } catch {
            // ignore
          }
        } else if (user.role === "candidate") {
          refreshNotifications();
        }
      }, 5000);
    };

    const stopPollingFallback = () => {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const connect = () => {
      if (closedByCleanup) return;
      const endpoint = user.role === "merchant" ? "/ws/merchant" : "/ws/candidate";
      ws = new WebSocket(getWsUrl(endpoint, token));

      ws.onopen = () => {
        setWsStatus("live");
        retryMs = 1500;
        stopPollingFallback();
        pingTimer = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send("ping");
          }
        }, 25000);
      };

      ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data);
          if (data.type === "payment_received" && user.role === "merchant") {
            handleIncomingPayment(data);
          } else if (data.type === "application_status" && user.role === "candidate") {
            refreshNotifications();
            const toastId = `cand-${Date.now()}`;
            setCandidateToasts((prev) => [{ ...data, toastId }, ...prev].slice(0, 3));
            playSoftChime(0.6);
            triggerBackgroundAlert("Application Status Updated", data.message);
            setTimeout(() => {
              setCandidateToasts((prev) => prev.filter((t) => t.toastId !== toastId));
            }, 6000);
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        if (pingTimer) clearInterval(pingTimer);
        if (closedByCleanup) return;
        setWsStatus("reconnecting");
        startPollingFallback();
        reconnectTimer = setTimeout(connect, retryMs);
        retryMs = Math.min(retryMs * 1.5, 15000);
      };

      ws.onerror = () => {
        if (ws) ws.close();
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (pingTimer) clearInterval(pingTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      stopPollingFallback();
      if (ws) ws.close();
    };
  }, [user, handleIncomingPayment, refreshNotifications]);

  const login = async (email, password) => {
    const res = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload) => {
    const res = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setMerchantAlerts([]);
    setNotifications([]);
    setCandidateToasts([]);
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        darkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        wsStatus,
        // Merchant soundbox + alerts
        soundEnabled,
        enableSoundbox,
        muted,
        toggleMute: () => setMuted((m) => !m),
        volume,
        setVolume,
        voiceLang,
        setVoiceLang,
        merchantAlerts,
        dismissMerchantAlert,
        latestPaymentEvent,
        // Candidate notifications
        notifications,
        unreadCount,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        candidateToasts,
        dismissCandidateToast: (id) =>
          setCandidateToasts((prev) => prev.filter((t) => t.toastId !== id)),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
