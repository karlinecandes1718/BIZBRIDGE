import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Briefcase, Building2, LogOut, Menu, QrCode, ShieldCheck, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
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
        ? "bg-indigo-50 text-indigo-700"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  const renderRoleLinks = () => {
    if (!user) {
      return (
        <>
          <NavLink to="/jobs" className={navLinkClass} onClick={() => setOpen(false)}>
            Browse Jobs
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
            Browse Jobs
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
            Pay Terminal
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
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-500 flex items-center justify-center text-white shadow-sm">
                <QrCode className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <span className="font-bold text-lg text-slate-900 tracking-tight">BizBridge</span>
                <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-wider text-indigo-600">
                  Jobs &amp; QR Pay
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">{renderRoleLinks()}</nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-xs font-medium text-slate-700">
                  {user.role === "merchant" && <Building2 className="w-3.5 h-3.5 text-indigo-600" />}
                  {user.role === "candidate" && <User className="w-3.5 h-3.5 text-emerald-600" />}
                  {user.role === "admin" && <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />}
                  <span className="truncate max-w-[140px]">
                    {user.merchant ? user.merchant.business_name : user.full_name}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-white text-[10px] uppercase tracking-wide text-slate-500 border border-slate-200">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <div className="flex flex-col gap-1">{renderRoleLinks()}</div>
          <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between">
            {user ? (
              <>
                <span className="text-xs font-medium text-slate-600">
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
                  className="flex-1 text-center py-2 rounded-lg border border-slate-200 text-sm font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold"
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
