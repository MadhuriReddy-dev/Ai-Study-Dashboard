import React, { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { auth } from "../firebase";
import {
  LayoutDashboard,
  CheckSquare,
  Timer,
  StickyNote,
  BarChart2,
  Calendar,
  Trophy,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  Palette,
} from "lucide-react";
import { clsx } from "clsx";
import { motion, AnimatePresence } from "framer-motion";

const Layout: React.FC = () => {
  const { user, profile } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleLogout = async () => {
    await auth.signOut();
    navigate("/login");
  };

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/" },
    { icon: CheckSquare, label: "Tasks", path: "/tasks" },
    { icon: Timer, label: "Pomodoro", path: "/pomodoro" },
    { icon: StickyNote, label: "Notes", path: "/notes" },
    { icon: Calendar, label: "Calendar", path: "/calendar" },
    { icon: BarChart2, label: "Analytics", path: "/analytics" },
    { icon: Trophy, label: "Leaderboard", path: "/leaderboard" },
  ];

  return (
    <div className="flex h-screen bg-slate-900 text-white overflow-hidden">
      {/* Sidebar */}
      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-50 w-64 bg-slate-800 border-r border-white/5 transition-transform duration-300 lg:relative lg:translate-x-0",
          !isSidebarOpen && "-translate-x-full",
        )}
      >
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-600 rounded-lg">
                <LayoutDashboard className="w-6 h-6" />
              </div>
              <span className="text-xl font-bold tracking-tight">AI Study</span>
            </div>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="flex-1 space-y-2 overflow-y-auto">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  clsx("sidebar-item", isActive && "sidebar-item-active")
                }
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto pt-6 border-t border-white/5 space-y-2">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="sidebar-item w-full"
            >
              <Settings className="w-5 h-5" />
              <span>Settings</span>
            </button>
            <button
              onClick={handleLogout}
              className="sidebar-item w-full text-rose-400 hover:bg-rose-500/10 hover:text-rose-400"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur-md border-b border-white/5">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 hover:bg-white/5 rounded-lg"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="hidden md:flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5 w-64">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search..."
                className="bg-transparent border-none outline-none text-sm w-full"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-white/5 rounded-lg relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full"></span>
            </button>
            <div className="flex items-center gap-3 pl-4 border-l border-white/5">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium">
                  {profile?.displayName || user?.email}
                </p>
                <p className="text-xs text-slate-400">
                  Level {profile?.level || 1}
                </p>
              </div>
              <NavLink
                to={`/profile/${profile?.displayName || user?.uid}`}
                className="hover:scale-105 transition-transform"
              >
                <img
                  src={
                    profile?.photoURL ||
                    `https://ui-avatars.com/api/?name=${profile?.displayName || "User"}&background=4F46E5&color=fff`
                  }
                  className="w-8 h-8 rounded-full border border-white/10"
                  alt="Profile"
                  referrerPolicy="no-referrer"
                />
              </NavLink>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Sidebar Overlay */}
      {!isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(true)}
        ></div>
      )}

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-800 border border-white/5 rounded-2xl w-full max-w-md p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-indigo-500" />
                  <h3 className="text-xl font-bold">Theme Settings</h3>
                </div>
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {[
                  { id: "dark", label: "Dark Slate", color: "bg-slate-900" },
                  { id: "light", label: "Light Mode", color: "bg-slate-100" },
                  {
                    id: "purple",
                    label: "Deep Purple",
                    color: "bg-purple-900",
                  },
                  { id: "blue", label: "Ocean Blue", color: "bg-blue-900" },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTheme(t.id as any)}
                    className={clsx(
                      "p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2",
                      theme === t.id
                        ? "border-indigo-600 bg-indigo-600/10"
                        : "border-white/5 hover:border-white/10",
                    )}
                  >
                    <div
                      className={clsx(
                        "w-8 h-8 rounded-full shadow-inner",
                        t.color,
                      )}
                    />
                    <span className="text-sm font-medium">{t.label}</span>
                  </button>
                ))}
              </div>

              <button
                onClick={() => setIsSettingsOpen(false)}
                className="w-full mt-8 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold transition-all"
              >
                Save Changes
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Layout;
