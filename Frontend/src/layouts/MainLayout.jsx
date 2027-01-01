import { useState, useEffect } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser, reset } from "../store/slices/authSlice";
import { 
  LayoutDashboard, 
  Sparkles, 
  Clock, 
  Mic, 
  LogOut, 
  Menu, 
  X,
  Bell
} from "lucide-react";
import RemindersModal from "../components/RemindersModal";
import NotificationPermissionBanner from "../components/NotificationPermissionBanner";
import { onForegroundMessage, requestNotificationPermissionAndGetToken } from "../config/firebase";
import toast from "react-hot-toast";

export default function MainLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [remindersModalOpen, setRemindersModalOpen] = useState(false);

  // Initialize foreground push message handling
  useEffect(() => {
    // If notification permission was already granted previously, auto-sync token
    if ("Notification" in window && Notification.permission === "granted") {
      requestNotificationPermissionAndGetToken();
    }

    const unsubscribe = onForegroundMessage((payload) => {
      const title = payload.notification?.title || payload.data?.title || "⏰ MIRA Reminder";
      const body = payload.notification?.body || payload.data?.body || "You have a scheduled reminder.";
      
      // Dispatch Native OS Desktop Notification (for Windows Action / Notification Center)
      if ("Notification" in window && Notification.permission === "granted") {
        try {
          if ("serviceWorker" in navigator) {
            navigator.serviceWorker.ready.then((reg) => {
              reg.showNotification(title, {
                body,
                icon: "/Logo.png",
                badge: "/Logo.png",
                tag: "mira-reminder-" + Date.now(),
                data: payload.data || {},
              });
            }).catch(() => {
              new Notification(title, { body, icon: "/Logo.png" });
            });
          } else {
            new Notification(title, { body, icon: "/Logo.png" });
          }
        } catch (e) {
          console.warn("Could not show native notification:", e);
        }
      }

      toast(
        (t) => (
          <div className="flex items-start gap-3 text-white">
            <div className="p-2 rounded-xl bg-zinc-800 border border-zinc-700 text-white shrink-0">
              <Bell size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">{title}</p>
              <p className="text-xs text-zinc-300 mt-0.5">{body}</p>
            </div>
            <button 
              onClick={() => {
                toast.dismiss(t.id);
                setRemindersModalOpen(true);
              }}
              className="px-2.5 py-1 bg-white text-black rounded text-xs font-semibold hover:bg-zinc-200 transition-colors shrink-0"
            >
              View
            </button>
          </div>
        ),
        {
          duration: 8000,
          style: {
            background: "#181818",
            border: "1px solid #333333",
            padding: "12px",
            borderRadius: "16px",
          },
        }
      );
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const handleLogout = () => {
    dispatch(logoutUser());
    dispatch(reset());
    navigate("/login");
  };

  const navItems = [
    { name: "Dashboard", path: "/app/dashboard", icon: <LayoutDashboard size={20} /> },
    { name: "MIRA", path: "/app/chat", icon: <Sparkles size={20} />, isPrimary: true },
    { name: "MIRA Voice", path: "/app/voice", icon: <Mic size={20} />, isPrimary: true },
    { name: "Reminders", path: "/app/reminders", icon: <Bell size={20} /> },
    { name: "History", path: "/app/history", icon: <Clock size={20} /> },
  ];

  const getInitials = (name) => {
    if (!name) return "U";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="min-h-screen bg-bg-100 flex text-text-100 font-body overflow-x-hidden">
      {/* Reminders & Exact-Time Job Scheduler Modal */}
      <RemindersModal 
        isOpen={remindersModalOpen} 
        onClose={() => setRemindersModalOpen(false)} 
      />

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-64 bg-bg-200 border-r border-primary-200 flex-col hidden md:flex z-20">
        <div className="px-6 py-5 flex items-center justify-between">
          <img src="/Logo.png" alt="MIRA" className="h-12 w-auto max-w-[180px] object-contain" />
        </div>

        <nav className="flex-1 px-4 mt-6 flex flex-col gap-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-md transition-all ${
                  isActive 
                    ? "bg-bg-300 text-accent-100 font-semibold" 
                    : "text-text-200 hover:bg-bg-300 hover:text-text-100"
                }`}
              >
                {item.icon}
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-primary-200">
          {/* User Profile Pill */}
          <Link
            to="/app/profile"
            className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all mb-2 ${
              location.pathname === "/app/profile" || location.pathname === "/app/settings"
                ? "bg-bg-300 text-text-100 ring-1 ring-primary-100"
                : "text-text-200 hover:bg-bg-300 hover:text-text-100"
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-zinc-800 text-white border border-zinc-700 flex items-center justify-center text-xs font-bold shrink-0 shadow">
              {getInitials(user?.name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white truncate">{user?.name || "User"}</div>
              <div className="text-xs text-text-200 capitalize">{user?.subscriptionTier || "Free"}</div>
            </div>
          </Link>

          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 mt-1 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-md transition-all text-sm cursor-pointer"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden animate-in fade-in duration-200">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Content */}
          <div className="fixed inset-y-0 left-0 w-64 max-w-[80vw] bg-bg-200 border-r border-primary-200 flex flex-col z-50 p-4 shadow-2xl animate-in slide-in-from-left duration-300">
            <div className="flex items-center justify-between p-2 mb-4">
              <img src="/Logo.png" alt="MIRA" className="h-10 w-auto object-contain" />
              <button 
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="flex-1 flex flex-col gap-2">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      isActive 
                        ? "bg-bg-300 text-accent-100 font-semibold" 
                        : "text-text-200 hover:bg-bg-300 hover:text-text-100"
                    }`}
                  >
                    {item.icon}
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-primary-200">
              {/* User Profile Pill */}
              <Link
                to="/app/profile"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all mb-2 ${
                  location.pathname === "/app/profile" || location.pathname === "/app/settings"
                    ? "bg-bg-300 text-text-100 ring-1 ring-primary-100"
                    : "text-text-200 hover:bg-bg-300 hover:text-text-100"
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-zinc-800 text-white border border-zinc-700 flex items-center justify-center text-xs font-bold shrink-0 shadow">
                  {getInitials(user?.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white truncate">{user?.name || "User"}</div>
                  <div className="text-xs text-text-200 capitalize">{user?.subscriptionTier || "Free"}</div>
                </div>
              </Link>

              <button 
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 mt-1 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-md transition-all text-sm cursor-pointer"
              >
                <LogOut size={18} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 md:pl-64 min-h-screen w-full">
        {/* Notification Permission Banner */}
        <NotificationPermissionBanner />

        {/* Header */}
        <header className="h-16 flex items-center justify-between px-4 sm:px-8 border-b border-primary-200 bg-bg-100/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <Link to="/app/profile" className="font-heading font-semibold text-base sm:text-lg text-text-100 hover:text-accent-100 transition-colors truncate max-w-[200px] sm:max-w-none">
              Welcome back, {user?.name?.split(" ")[0] || "User"}
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Reminders / Bell Icon Trigger */}
            <button
              onClick={() => setRemindersModalOpen(true)}
              className="relative p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 transition-all cursor-pointer shadow-sm"
              title="Reminders & Notifications"
            >
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-white animate-pulse" />
            </button>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-full overflow-x-hidden">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
