import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  Building2,
  LogOut,
  Menu,
  Moon,
  QrCode,
  ShieldCheck,
  Sun,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const {
    user,
    logout,
    darkMode,
    toggleDarkMode,
    unreadCount,
    soundEnabled,
    muted,
    toggleMute,
    wsStatus,
  } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
    }`;

  const renderRoleLinks = () => {
    if (!user) {
      return (
        <>
          <NavLink to="/jobs" className={navLinkClass} onClick={() => setOpen(false)}>
            Jobs &amp; Internships
          </NavLink>
          <NavLink to="/pay" className={navLinkClass} onClick={() => setOpen(false)}>
            Pay a Shop
          </NavLink>
        </>
      );
    }

    if (user.role === "candidate") {
      return (
        <>
          <NavLink to="/jobs" className={navLinkClass} onClick={() => setOpen(false)}>
            Jobs &amp; Internships
          </NavLink>
          <NavLink to="/candidate/applications" className={navLinkClass} onClick={() => setOpen(false)}>
            My Applications
          </NavLink>
          <NavLink to="/candidate/profile" className={navLinkClass} onClick={() => setOpen(false)}>
            Profile
          </NavLink>
          <NavLink to="/pay" className={navLinkClass} onClick={() => setOpen(false)}>
            Pay a Shop
          </NavLink>
        </>
      );
    }

    if (user.role === "merchant") {
      return (
        <>
          <NavLink to="/merchant/dashboard" className={navLinkClass} onClick={() => setOpen(false)}>
            Dashboard
          </NavLink>
          <NavLink to="/merchant/qr" className={navLinkClass} onClick={() => setOpen(false)}>
            My QR
          </NavLink>
          <NavLink to="/merchant/transactions" className={navLinkClass} onClick={() => setOpen(false)}>
            Transactions
          </NavLink>
          <NavLink to="/merchant/jobs" className={navLinkClass} onClick={() => setOpen(false)}>
            Manage Jobs
          </NavLink>
          <NavLink to="/merchant/applications" className={navLinkClass} onClick={() => setOpen(false)}>
            Applications
          </NavLink>
          <NavLink to="/pay" className={navLinkClass} onClick={() => setOpen(false)}>
            Demo Pay
          </NavLink>
        </>
      );
    }

    if (user.role === "admin") {
      return (
        <>
          <NavLink to="/admin" end className={navLinkClass} onClick={() => setOpen(false)}>
            Overview
          </NavLink>
          <NavLink to="/admin/users" className={navLinkClass} onClick={() => setOpen(false)}>
            Users
          </NavLink>
          <NavLink to="/admin/jobs" className={navLinkClass} onClick={() => setOpen(false)}>
            Jobs
          </NavLink>
          <NavLink to="/admin/applications" className={navLinkClass} onClick={() => setOpen(false)}>
            Applications
          </NavLink>
          <NavLink to="/admin/transactions" className={navLinkClass} onClick={() => setOpen(false)}>
            Transactions
          </NavLink>
        </>
      );
    }
    return null;
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-5">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-indigo-600 flex items-center justify-center text-white shadow-sm">
                <QrCode className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <span className="font-bold text-lg text-slate-900 dark:text-white tracking-tight">BizBridge</span>
                <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  Jobs &amp; Live QR Pay
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">{renderRoleLinks()}</nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Merchant Live & Sound Indicator */}
            {user?.role === "merchant" && (
              <div className="hidden sm:flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    wsStatus === "live"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                      : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      wsStatus === "live" ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                    }`}
                  />
                  {wsStatus === "live" ? "Live" : "Reconnecting"}
                </span>
                {soundEnabled && (
                  <button
                    type="button"
                    onClick={toggleMute}
                    title={muted ? "Unmute payment sound" : "Mute payment sound"}
                    className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {muted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
                  </button>
                )}
              </div>
            )}

            {/* Candidate Notification Bell */}
            {user?.role === "candidate" && (
              <Link
                to="/candidate/notifications"
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="hidden md:flex items-center gap-2">
              {user ? (
                <>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200">
                    {user.role === "merchant" && <Building2 className="w-3.5 h-3.5 text-teal-600" />}
                    {user.role === "candidate" && <User className="w-3.5 h-3.5 text-indigo-600" />}
                    {user.role === "admin" && <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />}
                    <span className="truncate max-w-[130px]">
                      {user.merchant ? user.merchant.business_name : user.full_name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-700 text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                      {user.role}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-colors"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>

            <button
              onClick={() => setOpen(!open)}
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle Menu"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1">
          <div className="flex flex-col gap-1">{renderRoleLinks()}</div>
          <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            {user ? (
              <>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {user.full_name} ({user.role})
                </span>
                <button
                  onClick={handleLogout}
                  className="text-sm font-semibold text-rose-600 px-3 py-1.5 rounded-lg bg-rose-50"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2 w-full">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium dark:text-slate-200"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
