import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { Toaster } from "react-hot-toast";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Home from "./pages/Home";
import Spaces from "./pages/Spaces";
import Goals from "./pages/Goals";
import Decisions from "./pages/Decisions";
import Memory from "./pages/Memory";
import Chat from "./pages/Chat";
import History from "./pages/History";
import Insights from "./pages/Insights";
import KnowledgeBase from "./pages/KnowledgeBase";
import MiraVoice from "./pages/MiraVoice";
import Profile from "./pages/Profile";
import Reminders from "./pages/Reminders";
import MainLayout from "./layouts/MainLayout";

// Protected Route Component (Requires Login)
const ProtectedRoute = ({ children }) => {
  const { user } = useSelector((state) => state.auth);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Public Route Component (Redirects to app if already logged in)
const PublicRoute = ({ children }) => {
  const { user } = useSelector((state) => state.auth);

  if (user) {
    return <Navigate to="/app/chat" replace />;
  }

  return children;
};

function App() {
  return (
    <Router>
      <Toaster position="bottom-right" />
      <Routes>
        {/* Public Landing Page */}
        <Route 
          path="/" 
          element={
            <PublicRoute>
              <Landing />
            </PublicRoute>
          } 
        />
        
        {/* Auth Routes */}
        <Route 
          path="/login" 
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } 
        />
        <Route 
          path="/signup" 
          element={
            <PublicRoute>
              <Signup />
            </PublicRoute>
          } 
        />
        
        {/* Protected App Routes */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/app/chat" replace />} />
          <Route path="dashboard" element={<Home />} />
          <Route path="spaces" element={<Spaces />} />
          <Route path="goals" element={<Goals />} />
          <Route path="decisions" element={<Decisions />} />
          <Route path="memory" element={<Memory />} />
          <Route path="chat" element={<Chat />} />
          <Route path="voice" element={<MiraVoice />} />
          <Route path="reminders" element={<Reminders />} />
          <Route path="history" element={<History />} />
          <Route path="insights" element={<Insights />} />
          <Route path="knowledge" element={<KnowledgeBase />} />
          <Route path="voice" element={<MiraVoice />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Profile />} />
        </Route>
        
        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
