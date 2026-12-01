import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AdminLayout from "./layouts/AdminLayout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import Organizations from "./pages/Organizations";
import Agents from "./pages/Agents";
import OrganizationDetails from "./pages/organizations/OrganizationDetails";
import Packages from "./pages/Packages";
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentCancel from "./pages/PaymentCancel";
import Finance from "./pages/Finance";
import Campaigns from "./pages/Campaigns";
import CampaignDetails from "./pages/CampaignDetails";
import Users from "./pages/Users";
import RolePermissions from "./pages/RolePermissions";

function Unauthorized() {
  return (
    <div className="container mt-5 text-center">
      <h2>403 - Access Denied</h2>
      <p>You don't have permission to access this page.</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/unauthorized" element={<Unauthorized />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route
            path="dashboard"
            element={
              <ProtectedRoute permission="view_dashboard">
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/packages" element={<Packages />} />
          <Route
            path="organizations"
            element={
              <ProtectedRoute permission="view_organizations">
                <Organizations />
              </ProtectedRoute>
            }
          />
          <Route path="/payment/success" element={<PaymentSuccess />} />
          <Route path="/payment/cancel" element={<PaymentCancel />} />
          <Route path="/organizations/:id" element={<OrganizationDetails />} />
          <Route path="/finance" element={<Finance />} />
          <Route
            path="agents"
            element={
              <ProtectedRoute permission="view_agents">
                <Agents />
              </ProtectedRoute>
            }
          />

          <Route
            path="campaigns"
            element={
              <ProtectedRoute permission="manage_campaigns">
                <Campaigns />
              </ProtectedRoute>
            }
          />
          <Route
            path="campaigns/:id"
            element={
              <ProtectedRoute permission="manage_campaigns">
                <CampaignDetails />
              </ProtectedRoute>
            }
          />
          <Route path="/users" element={<Users />} />
          <Route path="/role-permissions" element={<RolePermissions />} />
          <Route
            path="financial-reports"
            element={
              <ProtectedRoute permission="view_financial_reports">
                <h2>Financial Reports Module</h2>
              </ProtectedRoute>
            }
          />

          <Route
            path="call-logs"
            element={
              <ProtectedRoute permission="view_call_logs">
                <h2>Call Logs Module</h2>
              </ProtectedRoute>
            }
          />

          <Route
            path="users"
            element={
              <ProtectedRoute permission="manage_users">
                <h2>Users Module</h2>
              </ProtectedRoute>
            }
          />

          <Route
            path="settings"
            element={
              <ProtectedRoute permission="manage_settings">
                <h2>Settings Module</h2>
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
