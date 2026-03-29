import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "./BrandLogo";
import SoundEffectsToggle from "./SoundEffectsToggle";
import ThemeToggle from "./ThemeToggle";
import WeatherModeToggle from "./WeatherModeToggle";

export default function AppNavbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return null;
  }

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-2 py-2 sm:px-4 sm:py-3 lg:px-8">
      <div className="surface-strong mx-auto max-w-7xl rounded-2xl px-3 py-3 sm:px-4 sm:py-3">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/dashboard"
              className="pulse-soft shrink-0 rounded-xl border border-cyan-300/35 bg-cyan-300/12 px-2 py-1.5"
            >
              <BrandLogo iconSize={24} />
            </Link>

            <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-2">
              <WeatherModeToggle compact />
              <SoundEffectsToggle compact />
              <ThemeToggle compact />
              <button
                type="button"
                onClick={handleLogout}
                className="btn-outline !px-3 !py-1.5 whitespace-nowrap text-xs sm:text-sm"
              >
                Logout
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pr-1 text-xs sm:text-sm">
              <Link
                to="/dashboard"
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 transition-all ${
                  isActive("/dashboard")
                    ? "bg-cyan-300/20 text-cyan-100"
                    : "text-slate-300 hover:bg-slate-100/10 hover:text-white"
                }`}
              >
                Dashboard
              </Link>
              <Link
                to="/upload"
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 transition-all ${
                  isActive("/upload")
                    ? "bg-cyan-300/20 text-cyan-100"
                    : "text-slate-300 hover:bg-slate-100/10 hover:text-white"
                }`}
              >
                Upload
              </Link>
              {user.role === "admin" && (
                <Link
                  to="/admin"
                  className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 transition-all ${
                    isActive("/admin")
                      ? "bg-cyan-300/20 text-cyan-100"
                      : "text-slate-300 hover:bg-slate-100/10 hover:text-white"
                  }`}
                >
                  Admin
                </Link>
              )}
            </nav>

            <div className="hidden shrink-0 rounded-full border border-slate-400/30 bg-slate-900/70 px-3 py-1 text-xs text-slate-200 sm:block">
              <span className="font-semibold">{user.username}</span>
              <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-cyan-200">
                {user.role}
              </span>
            </div>
          </div>

          <div className="rounded-full border border-slate-400/30 bg-slate-900/70 px-3 py-1 text-[11px] text-slate-200 sm:hidden">
            <span className="font-semibold">{user.username}</span>
            <span className="ml-2 uppercase tracking-[0.2em] text-cyan-200">{user.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
