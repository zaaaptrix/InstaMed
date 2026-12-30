import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import CartDrawer from "./components/CartDrawer";
import ChemistLayout from "./components/ChemistLayout";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import ForgotPassword from "./pages/auth/ForgotPassword";
import Login from "./pages/auth/Login";
import ResetPassword from "./pages/auth/ResetPassword";
import Signup from "./pages/auth/Signup";
import Dashboard from "./pages/chemist/Dashboard";
import Inventory from "./pages/chemist/Inventory";
import Orders from "./pages/chemist/Orders";
import ShopProfile from "./pages/chemist/ShopProfile";
import Home from "./pages/customer/Home";
import MyOrders from "./pages/customer/MyOrders";
import Profile from "./pages/customer/Profile";
import SearchResults from "./pages/customer/SearchResults";
import ShopDetails from "./pages/customer/ShopDetails";

function AppShell() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const isChemistRoute = location.pathname.startsWith("/chemist");
  const isChemistProfile =
    isAuthenticated && user?.role === "chemist" && location.pathname === "/profile";
  const useChemistShell = isChemistRoute || isChemistProfile;

  const routes = (
    <Routes>
      {/* Guest-accessible discovery routes */}
      <Route path="/" element={<Home />} />
      <Route path="/search" element={<SearchResults />} />
      <Route path="/shops/:shopId" element={<ShopDetails />} />

      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Shared authenticated profile (renders inside Chemist sidebar when chemist) */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      {/* Protected customer route */}
      <Route
        path="/orders"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <MyOrders />
          </ProtectedRoute>
        }
      />

      {/* Protected chemist routes */}
      <Route
        path="/chemist"
        element={
          <ProtectedRoute allowedRoles={["chemist"]}>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/chemist/orders"
        element={
          <ProtectedRoute allowedRoles={["chemist"]}>
            <Orders />
          </ProtectedRoute>
        }
      />
      <Route
        path="/chemist/shop"
        element={
          <ProtectedRoute allowedRoles={["chemist"]}>
            <ShopProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/chemist/inventory"
        element={
          <ProtectedRoute allowedRoles={["chemist"]}>
            <Inventory />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );

  // Only render the dark Chemist Sidebar when signed in as a chemist on portal routes
  if (useChemistShell && isAuthenticated && user?.role === "chemist") {
    return <ChemistLayout>{routes}</ChemistLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Navbar />
      <CartDrawer />
      <div className="flex-1">{routes}</div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
