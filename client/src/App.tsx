import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { POSProvider } from './context/POSContext.js';
import { Layout } from './components/Layout.js';
import { Login } from './pages/Login.js';
import { POS } from './pages/POS.js';
import { Products } from './pages/Products.js';
import { Inventory } from './pages/Inventory.js';
import { Invoices } from './pages/Invoices.js';
import { Returns } from './pages/Returns.js';
import { Customers } from './pages/Customers.js';
import { Reports } from './pages/Reports.js';
import { Settings } from './pages/Settings.js';
import { Users } from './pages/Users.js';

const ProtectedRoute: React.FC<{ children: React.ReactNode; requireAdmin?: boolean }> = ({
  children,
  requireAdmin = false,
}) => {
  const { token, user, isAdmin } = useAuth();
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }
  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <POSProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<POS />} />
              <Route path="products" element={<Products />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="invoices" element={<Invoices />} />
              <Route path="returns" element={<Returns />} />
              <Route path="customers" element={<Customers />} />
              <Route
                path="reports"
                element={
                  <ProtectedRoute requireAdmin>
                    <Reports />
                  </ProtectedRoute>
                }
              />
              <Route
                path="settings"
                element={
                  <ProtectedRoute requireAdmin>
                    <Settings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="users"
                element={
                  <ProtectedRoute requireAdmin>
                    <Users />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </POSProvider>
    </AuthProvider>
  );
};

export default App;
