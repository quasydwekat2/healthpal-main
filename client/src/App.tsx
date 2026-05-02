import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import AppointmentsPage from "./pages/Appointments";
import MessagesPage from "./pages/Messages";
import SponsorshipsPage from "./pages/Sponsorships";
import InventoryPage from "./pages/Inventory";
import EducationPage from "./pages/Education";
import MentalPage from "./pages/Mental";
import NGOsPage from "./pages/NGOs";
import { useAuth } from "./state/AuthContext";
import Navbar from "./components/Navbar";
import Container from "./components/Container";

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <div>
      <Navbar />
      <Container>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/"
            element={
              <Protected>
                <Dashboard />
              </Protected>
            }
          />
          <Route
            path="/profile"
            element={
              <Protected>
                <Profile />
              </Protected>
            }
          />
          <Route
            path="/appointments"
            element={
              <Protected>
                <AppointmentsPage />
              </Protected>
            }
          />
          <Route
            path="/messages/*"
            element={
              <Protected>
                <MessagesPage />
              </Protected>
            }
          />
          <Route
            path="/sponsorships"
            element={
              <Protected>
                <SponsorshipsPage />
              </Protected>
            }
          />
          <Route
            path="/inventory"
            element={
              <Protected>
                <InventoryPage />
              </Protected>
            }
          />
          <Route
            path="/education"
            element={
              <Protected>
                <EducationPage />
              </Protected>
            }
          />
          <Route
            path="/mental"
            element={
              <Protected>
                <MentalPage />
              </Protected>
            }
          />
          <Route
            path="/ngos"
            element={
              <Protected>
                <NGOsPage />
              </Protected>
            }
          />
        </Routes>
      </Container>
    </div>
  );
}
