import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loginUser, reset } from "../store/slices/authSlice";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user, isLoading, isError, isSuccess, message } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    if (isSuccess || user) {
      navigate("/app/chat");
    }
    return () => {
      dispatch(reset());
    };
  }, [user, isSuccess, navigate, dispatch]);

  const handleLogin = (e) => {
    e.preventDefault();
    dispatch(loginUser({ email, password }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-100 p-4">
      <div className="w-full max-w-md bg-bg-200 border border-primary-200 rounded-2xl p-8 flex flex-col gap-6">
        <div className="flex flex-col items-center mb-2">
          <div className="w-12 h-12 bg-accent-100 rounded-xl mb-4 flex items-center justify-center text-bg-100 font-bold text-xl">
            M
          </div>
          <h1 className="text-2xl font-heading font-bold text-text-100">Welcome back to MIRA</h1>
          <p className="text-primary-300 text-sm mt-1">Sign in to continue your journey</p>
        </div>
        
        {isError && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 text-sm rounded-xl px-4 py-3 text-center">
            {message || "Invalid email or password"}
          </div>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-200" htmlFor="email">Email</label>
            <input 
              type="email" 
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-bg-100 border border-primary-200 text-text-100 rounded-xl px-4 py-3 outline-none focus:border-accent-100 transition-colors placeholder:text-primary-200" 
              placeholder="you@example.com" 
              required
            />
          </div>
          
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-text-200" htmlFor="password">Password</label>
              <a href="#" className="text-xs text-accent-100 hover:underline">Forgot password?</a>
            </div>
            <input 
              type="password" 
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-bg-100 border border-primary-200 text-text-100 rounded-xl px-4 py-3 outline-none focus:border-accent-100 transition-colors placeholder:text-primary-200" 
              placeholder="••••••••" 
              required
            />
          </div>
          
          <button 
            type="submit" 
            disabled={isLoading}
            className="mt-2 bg-accent-100 text-bg-100 font-semibold py-3 rounded-xl hover:bg-accent-100/90 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isLoading ? "Signing In..." : "Sign In"}
          </button>
        </form>
        
        <div className="text-center text-sm text-text-200 mt-2">
          Don't have an account? <Link to="/signup" className="text-accent-100 font-medium hover:underline">Sign up</Link>
        </div>
      </div>
    </div>
  );
}
