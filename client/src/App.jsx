import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DonorDashboardPage from './pages/DonorDashboardPage';
import RecipientDashboardPage from './pages/RecipientDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ProfilePage from './pages/ProfilePage';
import CreateListingPage from './pages/CreateListingPage';
import MatchingPage from './pages/MatchingPage';
import RequestTrackingPage from './pages/RequestTrackingPage';
import BrowsePage from './pages/BrowsePage';
import ListingDetailPage from './pages/ListingDetailPage';
import AnalyticsPage from './pages/AnalyticsPage';
import NotFoundPage from './pages/NotFoundPage';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            
            {/* Browse Surplus */}
            <Route path="browse" element={<BrowsePage />} />
            <Route path="listings/:id" element={<ListingDetailPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />

            {/* Request Tracking & Pickup */}
            <Route
              path="requests/:id"
              element={
                <ProtectedRoute>
                  <RequestTrackingPage />
                </ProtectedRoute>
              }
            />

            {/* Donor Routes */}
            <Route
              path="donor"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={['DONOR']}>
                    <DonorDashboardPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="donor/listings/new"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={['DONOR']}>
                    <CreateListingPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="donor/listings/:id/matches"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <MatchingPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />

            {/* Recipient Routes */}
            <Route
              path="recipient"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={['RECIPIENT']}>
                    <RecipientDashboardPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="admin"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={['ADMIN']}>
                    <AdminDashboardPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />

            {/* Profile Route */}
            <Route
              path="profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
