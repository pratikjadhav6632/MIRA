import { useState } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser, reset } from "../store/slices/authSlice";
import { toggleMemoryPrivacy } from "../store/slices/memorySlice";
import { 
  LayoutDashboard, 
  Sparkles, 
  Settings, 
  Menu,
  Clock,
  Book,
  Folder,
  BrainCircuit,
  Target,
  Scale,
  Mic,
  LogOut,
  Lightbulb
} from "lucide-react";

export default function MainLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const [memoryEnabled, setMemoryEnabled] = useState(user?.memoryEnabled !== false); // default to true if undefined

  const handleLogout = () => {
    dispatch(logoutUser());
    dispatch(reset());
    navigate("/login");
  };

  const handleToggleMemory = () => {
    dispatch(toggleMemoryPrivacy());
    setMemoryEnabled(!memoryEnabled);
  };

  const navItems = [
    { name: "MIRA", path: "/app/chat", icon: <Sparkles size={20} />, isPrimary: true },
    { name: "MIRA Voice", path: "/app/voice", icon: <Mic size={20} />, isPrimary: true },
    { name: "Dashboard", path: "/app/dashboard", icon: <LayoutDashboard size={20} /> },
    { name: "History", path: "/app/history", icon: <Clock size={20} /> },
    { name: "Knowledge Base", path: "/app/knowledge", icon: <Book size={20} /> },
    { name: "Spaces", path: "/app/spaces", icon: <Folder size={20} /> },
    { name: "Goals", path: "/app/goals", icon: <Target size={20} /> },
    { name: "Decisions", path: "/app/decisions", icon: <Scale size={20} /> },
    { name: "AI Brain", path: "/app/memory", icon: <BrainCircuit size={20} /> },
  ];

  return (
    <div className="min-h-screen bg-bg-100 flex text-text-100 font-body">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-64 bg-bg-200 border-r border-primary-200 flex-col hidden md:flex z-20">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-accent-100 rounded-md flex items-center justify-center text-bg-100 font-bold">
            M
          </div>
          <span className="font-heading font-bold text-xl tracking-wide">MIRA</span>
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
          <Link
            to="/app/insights"
            className={`flex items-center gap-3 px-4 py-3 rounded-md transition-all mb-2 ${
              location.pathname === "/app/insights"
                ? "bg-bg-300 text-accent-100 font-semibold"
                : "text-text-200 hover:bg-bg-300 hover:text-text-100"
            }`}
          >
            <Lightbulb size={20} />
            <span>Insights</span>
          </Link>
          <div className="flex items-center gap-3 px-4 py-3 text-text-200 hover:bg-bg-300 hover:text-text-100 rounded-md transition-all cursor-pointer">
            <Settings size={20} />
            <span>Settings</span>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 mt-2 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-md transition-all"
          >
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 md:pl-64 min-h-screen">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-8 border-b border-primary-200 bg-bg-100/80 backdrop-blur-md sticky top-0 z-10">
          <h2 className="font-heading font-semibold text-lg text-text-100">
            Welcome back, {user?.name?.split(" ")[0] || "User"}
          </h2>
          <div className="flex items-center gap-6">
            
            {/* AI Privacy Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-text-200 uppercase tracking-wide">AI Memory</span>
              <button 
                onClick={handleToggleMemory}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${memoryEnabled ? 'bg-accent-100' : 'bg-bg-300'}`}
              >
                <span className={`inline-block h-3 w-3 transform rounded-full bg-bg-100 transition-transform ${memoryEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="px-3 py-1 bg-bg-200 border border-primary-200 text-text-100 text-xs font-semibold rounded-full uppercase tracking-wider">
              {user?.subscriptionTier || "PRO"}
            </div>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <div className="flex-1 p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
