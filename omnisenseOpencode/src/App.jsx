import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Home from "./pages/Home.jsx";

const Login = lazy(() => import("./pages/Login.jsx"));
const Register = lazy(() => import("./pages/Register.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const Contact = lazy(() => import("./pages/Contact.jsx"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard.jsx"));

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="route-loading" role="status">
        Cargando…
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
}

function AdminProtected({ children }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) {
    return (
      <div className="route-loading" role="status">
        Cargando…
      </div>
    );
  }
  return isAdmin ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="route-loading" role="status">
          Cargando…
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/contacto" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/app"
          element={
            <Protected>
              <Dashboard />
            </Protected>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminProtected>
              <AdminDashboard />
            </AdminProtected>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
