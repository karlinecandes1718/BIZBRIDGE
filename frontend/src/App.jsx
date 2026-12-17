import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import LiveAlerts from "./components/LiveAlerts";
import ProtectedRoute from "./components/ProtectedRoute";

import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import JobsListPage from "./pages/JobsListPage";
import JobDetailPage from "./pages/JobDetailPage";
import PayPage from "./pages/PayPage";
import ReceiptPage from "./pages/ReceiptPage";

import CandidateProfilePage from "./pages/CandidateProfilePage";
import CandidateApplicationsPage from "./pages/CandidateApplicationsPage";
import CandidateNotificationsPage from "./pages/CandidateNotificationsPage";

import MerchantDashboardPage from "./pages/MerchantDashboardPage";
import MerchantQRPage from "./pages/MerchantQRPage";
import MerchantTransactionsPage from "./pages/MerchantTransactionsPage";
import MerchantJobsPage from "./pages/MerchantJobsPage";
import MerchantApplicationsPage from "./pages/MerchantApplicationsPage";

import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AdminJobsPage from "./pages/AdminJobsPage";
import AdminApplicationsPage from "./pages/AdminApplicationsPage";
import AdminTransactionsPage from "./pages/AdminTransactionsPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
          <Navbar />
          <LiveAlerts />
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/jobs" element={<JobsListPage />} />
              <Route path="/jobs/:id" element={<JobDetailPage />} />
              <Route path="/pay" element={<PayPage />} />
              <Route path="/pay/:code" element={<PayPage />} />
              <Route path="/receipt/:receiptNumber" element={<ReceiptPage />} />
              <Route path="/receipts/:receiptNumber" element={<ReceiptPage />} />

              {/* Candidate Routes */}
              <Route
                path="/candidate/profile"
                element={
                  <ProtectedRoute roles={["candidate"]}>
                    <CandidateProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/applications"
                element={
                  <ProtectedRoute roles={["candidate"]}>
                    <CandidateApplicationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/notifications"
                element={
                  <ProtectedRoute roles={["candidate"]}>
                    <CandidateNotificationsPage />
                  </ProtectedRoute>
                }
              />

              {/* Merchant Routes */}
              <Route
                path="/merchant/dashboard"
                element={
                  <ProtectedRoute roles={["merchant"]}>
                    <MerchantDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/merchant/qr"
                element={
                  <ProtectedRoute roles={["merchant"]}>
                    <MerchantQRPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/merchant/transactions"
                element={
                  <ProtectedRoute roles={["merchant"]}>
                    <MerchantTransactionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/merchant/jobs"
                element={
                  <ProtectedRoute roles={["merchant"]}>
                    <MerchantJobsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/merchant/applications"
                element={
                  <ProtectedRoute roles={["merchant"]}>
                    <MerchantApplicationsPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={["admin"]}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute roles={["admin"]}>
                    <AdminUsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/jobs"
                element={
                  <ProtectedRoute roles={["admin"]}>
                    <AdminJobsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/applications"
                element={
                  <ProtectedRoute roles={["admin"]}>
                    <AdminApplicationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/transactions"
                element={
                  <ProtectedRoute roles={["admin"]}>
                    <AdminTransactionsPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 text-center text-xs text-slate-400">
            BizBridge MVP &bull; Unified Job &amp; Internship Board + Live Merchant QR Soundbox
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
