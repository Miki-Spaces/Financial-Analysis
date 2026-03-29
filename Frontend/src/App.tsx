import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import BackgroundDecor from "./components/BackgroundDecor";
import BrandLogo from "./components/BrandLogo";
import InteractionSoundEngine from "./components/InteractionSoundEngine";
import ProtectedRoute from "./components/ProtectedRoute";
import SoundEffectsToggle from "./components/SoundEffectsToggle";
import ThemeToggle from "./components/ThemeToggle";
import WeatherSoundEngine from "./components/WeatherSoundEngine";
import WeatherModeToggle from "./components/WeatherModeToggle";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Admin from "./pages/Admin";
import Upload from "./pages/Upload";
import AdminLayout from "./layouts/AdminLayout";

function App() {
  const location = useLocation();
  const normalizedPath = location.pathname.replace(/\/+$/, "") || "/";
  const isPublicRoute = ["/login", "/register", "/reset-password"].includes(normalizedPath);

  return (
    <>
      <BackgroundDecor />
      <WeatherSoundEngine />
      <InteractionSoundEngine />

      <div className="relative z-[1]">
        {isPublicRoute && (
          <div className="fixed inset-x-0 top-3 z-[90] px-3 sm:top-4 sm:px-4">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <BrandLogo
                className="surface-strong self-start rounded-2xl border border-cyan-300/35 px-3 py-2"
                iconSize={30}
              />
              <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                <WeatherModeToggle />
                <SoundEffectsToggle />
                <ThemeToggle />
              </div>
            </div>
          </div>
        )}

        <div key={normalizedPath} className="route-enter">
          <Routes location={location}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <AdminLayout>
                    <Dashboard />
                  </AdminLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/upload"
              element={
                <ProtectedRoute>
                  <AdminLayout>
                    <Upload />
                  </AdminLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute role="admin">
                  <AdminLayout>
                    <Admin />
                  </AdminLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </div>
    </>
  );
}

export default App;
