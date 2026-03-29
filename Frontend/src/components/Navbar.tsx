import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
    const { user, logout, isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // ❌ ถ้าไม่ login ไม่ต้องแสดง Navbar
    if (!isAuthenticated || !user) return null;

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const isActive = (path: string) =>
        location.pathname === path
            ? "text-cyan-400 border-b-2 border-cyan-400"
            : "text-gray-400 hover:text-cyan-300";

    const roleBadgeColor =
        user.role === "admin"
            ? "text-cyan-400"
            : "text-green-400";

    return (
        <nav className="w-full h-16 bg-gradient-to-r from-black via-gray-900 to-black border-b border-gray-800 flex items-center justify-between px-8">

            {/* LEFT */}
            <div className="flex items-center">

                {/* Logo */}
                <div className="text-cyan-400 font-bold text-lg tracking-widest mr-8">
                    💳 FINANCE•SLIP
                </div>

                {/* Divider */}
                <div className="h-7 w-px bg-gradient-to-b from-transparent via-gray-600 to-transparent mr-8" />

                {/* Menu */}
                <div className="flex items-center space-x-8">
                    <Link
                        to="/dashboard"
                        className={`text-sm pb-1 transition-all duration-200 ${isActive("/dashboard")}`}
                    >
                        📊 Dashboard
                    </Link>

                    {/* 🔥 แสดงเฉพาะ admin */}
                    {user.role === "admin" && (
                        <Link
                            to="/admin"
                            className={`text-sm pb-1 transition-all duration-200 ${isActive("/admin")}`}
                        >
                            🛠 Admin Panel
                        </Link>
                    )}
                </div>
            </div>

            {/* RIGHT */}
            <div className="flex items-center space-x-6">

                {/* User badge */}
                <div className="flex items-center space-x-2 bg-gray-800/80 border border-gray-700 px-4 py-1.5 rounded-full">
                    <span className="text-gray-300 text-sm">
                        {user.username}
                    </span>
                    <span className={`text-xs tracking-widest ${roleBadgeColor}`}>
                        {user.role.toUpperCase()}
                    </span>
                </div>

                {/* Logout */}
                <button
                    onClick={handleLogout}
                    className="text-sm text-red-400 hover:text-red-300 transition"
                >
                    ⏻ Logout
                </button>
            </div>
        </nav>
    );
}