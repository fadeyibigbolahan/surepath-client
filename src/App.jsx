import { HashRouter, Navigate, Route, Routes } from "react-router-dom";

// Staff layout
import AppLayout from "./components/layout/AppLayout";

// Member layout
import MemberLayout from "./components/member/MemberLayout";

// Staff authentication components
import ProtectedRoute from "./components/auth/ProtectedRoute";
import AdminRoute from "./components/auth/AdminRoute";
import PasswordChangeRoute from "./components/auth/PasswordChangeRoute";

// Member authentication component
import MemberProtectedRoute from "./components/auth/MemberProtectedRoute";

// Staff pages
import LoginPage from "./pages/LoginPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import DashboardPage from "./pages/DashboardPage";
import ConsultationsPage from "./pages/ConsultationsPage";
import MembersPage from "./pages/MembersPage";
import ConsultationDetailPage from "./pages/ConsultationDetailPage";
import StaffPage from "./pages/StaffPage";

// Member pages
import MemberLoginPage from "./pages/member/MemberLoginPage";
import AcceptInvitationPage from "./pages/member/AcceptInvitationPage";
import MemberDashboardPage from "./pages/member/MemberDashboardPage";
import MemberConsultationsPage from "./pages/member/MemberConsultationsPage";
import MemberConsultationDetailPage from "./pages/member/MemberConsultationDetailPage";
import MemberMessagesPage from "./pages/member/MemberMessagesPage";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        {/* =========================================
            PUBLIC STAFF AUTHENTICATION
        ========================================= */}

        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/change-password"
          element={
            <PasswordChangeRoute>
              <ChangePasswordPage />
            </PasswordChangeRoute>
          }
        />

        <Route
          path="/initial-admin-setup"
          element={<Navigate to="/login" replace />}
        />

        {/* =========================================
            PUBLIC MEMBER AUTHENTICATION
        ========================================= */}

        <Route path="/member/login" element={<MemberLoginPage />} />

        <Route
          path="/member/accept-invitation"
          element={<AcceptInvitationPage />}
        />

        {/* =========================================
            PROTECTED MEMBER WORKSPACE
        ========================================= */}

        <Route
          path="/member"
          element={
            <MemberProtectedRoute>
              <MemberLayout />
            </MemberProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/member/dashboard" replace />} />

          <Route path="dashboard" element={<MemberDashboardPage />} />

          <Route path="consultations" element={<MemberConsultationsPage />} />

          <Route
            path="consultations/:id"
            element={<MemberConsultationDetailPage />}
          />

          <Route path="messages" element={<MemberMessagesPage />} />

          <Route
            path="account"
            element={
              <div className="rounded-2xl border border-slate-200 bg-white p-8">
                Account settings coming soon.
              </div>
            }
          />
        </Route>

        {/* =========================================
            PROTECTED STAFF WORKSPACE
        ========================================= */}

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />

          <Route path="consultations" element={<ConsultationsPage />} />

          <Route
            path="consultations/:id"
            element={<ConsultationDetailPage />}
          />

          <Route path="members" element={<MembersPage />} />

          <Route
            path="staff"
            element={
              <AdminRoute>
                <StaffPage />
              </AdminRoute>
            }
          />

          {/* Unknown staff routes */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
