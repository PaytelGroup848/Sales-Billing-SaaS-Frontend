import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import { Spinner } from "./components/ui/Spinner.jsx";
import { Login } from "./pages/auth/Login.jsx";
import { SignupPage } from "./pages/auth/SignupPage.jsx";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage.jsx";
import { ResetPasswordPage } from "./pages/auth/ResetPasswordPage.jsx";
import { PricingPage } from "./pages/pricing/PricingPage.jsx";
import { Clients } from "./pages/sales/Clients.jsx";
import { Billing } from "./pages/sales/Billing.jsx";
import { AccountantBilling } from "./pages/accountant/AccountantBilling.jsx";
import { SuperAdminDashboard } from "./pages/superadmin/SuperAdminDashboard.jsx";
import { Users } from "./pages/superadmin/Users.jsx";
import { Company } from "./pages/superadmin/Company.jsx";
import { AllBills } from "./pages/superadmin/AllBills.jsx";
import { AllClients } from "./pages/superadmin/AllClients.jsx";
import { SalesRenewals } from "./pages/sales/SalesRenewals.jsx";
import { AdminRenewals } from "./pages/superadmin/AdminRenewals.jsx";
import { ClientsWithoutBills } from "./pages/superadmin/ClientsWithoutBills.jsx";

import { ProformaInvoice } from "./pages/superadmin/ProformaInvoice.jsx";

import { LostClients } from "./pages/LostClients.jsx";
import { Items } from "./pages/items/Items.jsx";
import { SharePage } from "./features/bills/SharePage.jsx";

// An Owner (superadmin) who hasn't subscribed yet (plan = "None") can only
// access the dashboard and the pricing page. Every other module redirects to
// the pricing page until a plan is activated.
const PLAN_EXEMPT_PATHS = ["/", "/admin/dashboard", "/pricing"];

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const hasNoPlan =
    user.role === "superadmin" && (!user.plan || user.plan === "None");

  if (hasNoPlan && !PLAN_EXEMPT_PATHS.includes(location.pathname)) {
    return <Navigate to="/pricing" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === "superadmin") {
      return <Navigate to="/admin/dashboard" replace />;
    } else if (user.role === "sales") {
      return <Navigate to="/sales/clients" replace />;
    } else if (user.role === "accountant") {
      return <Navigate to="/accountant/billing" replace />;
    }
  }

  return children;
};

function App() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={!user ? <Login /> : <Navigate to="/" replace />}
      />
      <Route
        path="/signup"
        element={!user ? <SignupPage /> : <Navigate to="/" replace />}
      />
      <Route
        path="/forgot-password"
        element={!user ? <ForgotPasswordPage /> : <Navigate to="/" replace />}
      />
      <Route
        path="/reset-password/:token"
        element={!user ? <ResetPasswordPage /> : <Navigate to="/" replace />}
      />
      <Route
        path="/pricing"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <PricingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            {user?.role === "sales" && <Navigate to="/sales/billing" replace />}

            {user?.role === "accountant" && (
              <Navigate to="/accountant/billing" replace />
            )}
            {user?.role === "superadmin" && (
              <Navigate to="/admin/dashboard" replace />
            )}
          </ProtectedRoute>
        }
      />

      {/* Sales Routes */}
      <Route
        path="/sales/clients"
        element={
          <ProtectedRoute allowedRoles={["sales", "superadmin"]}>
            <Clients />
          </ProtectedRoute>
        }
      />

      <Route
        path="/sales/billing"
        element={
          <ProtectedRoute allowedRoles={["sales", "superadmin"]}>
            <Billing />
          </ProtectedRoute>
        }
      />
      <Route
        path="/sales/billing-renewal"
        element={
          <ProtectedRoute allowedRoles={["sales", "superadmin"]}>
            <SalesRenewals />
          </ProtectedRoute>
        }
      />

      {/* Accountant Routes */}
      <Route
        path="/accountant/billing"
        element={
          <ProtectedRoute allowedRoles={["accountant", "superadmin"]}>
            <AccountantBilling />
          </ProtectedRoute>
        }
      />

      {/* SuperAdmin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/proforma-invoice"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <ProformaInvoice />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/clients-without-bills"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <ClientsWithoutBills />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <Users />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/company"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <Company />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bills"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <AllBills />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/clients"
        element={
          <ProtectedRoute>
            <AllClients />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/items"
        element={
          <ProtectedRoute allowedRoles={["superadmin", "accountant"]}>
            <Items />
          </ProtectedRoute>
        }
      />
      <Route
        path="/sales/items"
        element={
          <ProtectedRoute allowedRoles={["sales", "superadmin"]}>
            <Items />
          </ProtectedRoute>
        }
      />
      <Route
        path="/share/:shareId"
        element={
          <ProtectedRoute allowedRoles={["sales", "superadmin"]}>
            <SharePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/billing-renewal"
        element={
          <ProtectedRoute allowedRoles={["superadmin", "accountant"]}>
            <AdminRenewals />
          </ProtectedRoute>
        }
      />
      <Route
        path="/lost-clients"
        element={
          <ProtectedRoute>
            <LostClients />
          </ProtectedRoute>
        }
      />

      {/*  Server Admin Routes */}
    </Routes>
  );
}

export default App;
