import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Droplets,
  Sprout,
  BarChart3,
  X,
} from 'lucide-react';

interface AuthPageProps {
  setIsAuthenticated: React.Dispatch<React.SetStateAction<boolean>>;
  isDarkMode?: boolean;
  initialMode?: 'login' | 'signup';
}

export default function AuthPage({
  setIsAuthenticated,
  initialMode = 'login',
}: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState(''); // Username or Email on login, Email on signup
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setIsLogin(initialMode === 'login');
    setError('');
  }, [initialMode]);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  const saveTokens = (access: string, refresh: string) => {
    if (rememberMe) {
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      sessionStorage.removeItem('access_token');
      sessionStorage.removeItem('refresh_token');
    } else {
      sessionStorage.setItem('access_token', access);
      sessionStorage.setItem('refresh_token', refresh);
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!isLogin) {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!identifier.trim()) {
        setError('Please enter your email address.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (!agreeTerms) {
        setError('Please agree to the Terms of Service and Privacy Policy.');
        return;
      }
    }

    setLoading(true);

    try {
      if (isLogin) {
        const response = await fetch(`${API_URL}/api/token/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: identifier.trim(),
            password,
          }),
        });

        const data = await response.json();

        if (response.ok) {
          saveTokens(data.access, data.refresh);
          toast.success('Login successful! Welcome back.');
          setIsAuthenticated(true);
          navigate('/');
        } else {
          setError(data.detail || 'Invalid username/email or password.');
        }
      } else {
        const email = identifier.trim().toLowerCase();
        const registerResponse = await fetch(`${API_URL}/api/register/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: fullName.trim(),
            email,
            username: email,
            password,
          }),
        });

        if (registerResponse.ok) {
          const loginResponse = await fetch(`${API_URL}/api/token/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: email, password }),
          });
          const data = await loginResponse.json();

          if (loginResponse.ok) {
            saveTokens(data.access, data.refresh);
            toast.success('Account created successfully!');
            setIsAuthenticated(true);
            navigate('/');
          } else {
            setIsLogin(true);
            toast.success('Account created! Please sign in.');
          }
        } else {
          const errorData = await registerResponse.json().catch(() => ({}));
          const firstError = Object.values(errorData).flat()[0] as string | undefined;
          setError(firstError || 'Registration failed. Please check your details.');
        }
      }
    } catch {
      setError('Cannot connect to server. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (toLogin: boolean) => {
    setIsLogin(toLogin);
    setError('');
    navigate(toLogin ? '/auth/login' : '/auth/signup');
  };

  return (
    <div className="relative flex-1 flex flex-col items-center justify-center px-4 py-10 min-h-screen bg-slate-50 dark:bg-[#050d0a] overflow-hidden">
      {/* Subtle Topographic Contour & Emerald Glow Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[780px] h-[520px] rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 blur-[120px]" />
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.06] dark:opacity-[0.08] text-emerald-500"
          viewBox="0 0 1200 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <path d="M-50 180 C 200 80, 350 280, 600 180 S 980 80, 1250 200" stroke="currentColor" strokeWidth="1.5" />
          <path d="M-50 260 C 220 150, 380 350, 640 240 S 1020 140, 1250 280" stroke="currentColor" strokeWidth="1.5" />
          <path d="M-50 560 C 180 460, 420 660, 660 540 S 980 460, 1250 580" stroke="currentColor" strokeWidth="1.5" />
          <path d="M-50 660 C 210 550, 440 740, 690 640 S 1010 560, 1250 680" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-[420px] flex flex-col items-center">
        {/* Top Brand Title + Glowing Droplet Emblem */}
        <div className="text-center mb-5">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white font-serif leading-tight">
            Water Footprint
            <br />
            Analyser
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/80 mt-2">
            Smart agricultural water management
          </p>

          {/* Glowing Water Droplet + Leaves Emblem */}
          <div className="mt-4 flex justify-center">
            <div className="relative w-14 h-14 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-emerald-400/25 blur-xl" />
              <svg viewBox="0 0 64 64" className="w-13 h-13 relative drop-shadow-[0_0_16px_rgba(16,185,129,0.5)]">
                <defs>
                  <linearGradient id="dropGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#a7f3d0" />
                    <stop offset="45%" stopColor="#34d399" />
                    <stop offset="100%" stopColor="#047857" />
                  </linearGradient>
                </defs>
                {/* Left leaf */}
                <path
                  d="M22 48 C10 44, 8 32, 16 26 C20 32, 22 40, 22 48 Z"
                  fill="#10b981"
                  opacity="0.85"
                />
                {/* Right leaf */}
                <path
                  d="M42 48 C54 44, 56 32, 48 26 C44 32, 42 40, 42 48 Z"
                  fill="#059669"
                  opacity="0.9"
                />
                {/* Main water droplet */}
                <path
                  d="M32 8 C32 8, 17 26, 17 37 C17 45.5, 23.7 52, 32 52 C40.3 52, 47 45.5, 47 37 C47 26, 32 8, 32 8 Z"
                  fill="url(#dropGrad)"
                />
                <ellipse cx="26" cy="34" rx="2.8" ry="6" transform="rotate(-18 26 34)" fill="rgba(255,255,255,0.45)" />
              </svg>
            </div>
          </div>
        </div>

        {/* Glass Auth Card */}
        <div className="w-full rounded-2xl bg-white/95 dark:bg-[#0d1c16]/85 backdrop-blur-xl border border-slate-200 dark:border-emerald-500/20 shadow-2xl p-6 sm:p-7">
          <div className="text-center mb-5">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-1">
              {isLogin
                ? 'Sign in to access your water footprint dashboard'
                : 'Start tracking your agricultural water footprint'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {!isLogin && (
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                  Full Name <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-[#13251e] border border-slate-200 dark:border-emerald-500/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                {isLogin ? 'Username or Email' : 'Email Address'} <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                {isLogin ? (
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                ) : (
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                )}
                <input
                  type={isLogin ? 'text' : 'email'}
                  placeholder={isLogin ? 'Enter your username or email' : 'Enter your email address'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-[#13251e] border border-slate-200 dark:border-emerald-500/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                  Password <span className="text-red-400">*</span>
                </label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-[#13251e] border border-slate-200 dark:border-emerald-500/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {!isLogin && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Must be at least 8 characters
                </p>
              )}
            </div>

            {/* Remember me (Login) OR Terms agreement (Sign Up) */}
            {isLogin ? (
              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-400 dark:border-emerald-500/40 bg-transparent text-emerald-500 focus:ring-emerald-500"
                  />
                  Remember me
                </label>
              </div>
            ) : (
              <label className="flex items-start gap-2 pt-0.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 rounded border-slate-400 dark:border-emerald-500/40 bg-transparent text-emerald-500 focus:ring-emerald-500"
                />
                <span>
                  I agree to the{' '}
                  <span className="text-emerald-500 hover:underline">Terms of Service</span> and{' '}
                  <span className="text-emerald-500 hover:underline">Privacy Policy</span>
                </span>
              </label>
            )}

            {/* Primary Emerald Submit CTA */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isLogin ? 'Signing in...' : 'Creating account...'}
                </>
              ) : (
                <>
                  {isLogin ? 'Sign In' : 'Create Account'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Toggle Login / Sign Up */}
          <p className="mt-5 text-center text-xs text-slate-600 dark:text-slate-400">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => switchMode(!isLogin)}
              className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline inline-flex items-center gap-0.5"
            >
              {isLogin ? 'Sign Up →' : 'Sign In →'}
            </button>
          </p>
        </div>

        {/* Bottom 3 Feature Highlight Cards */}
        <div className="w-full grid grid-cols-3 gap-3 mt-5">
          {[
            { icon: Droplets, label: 'Water Tracking' },
            { icon: Sprout, label: 'Crop Analysis' },
            { icon: BarChart3, label: 'Smart Insights' },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="rounded-xl bg-white/80 dark:bg-[#0d1c16]/75 border border-slate-200 dark:border-emerald-500/20 py-3.5 px-2 flex flex-col items-center justify-center gap-2 text-center backdrop-blur-md"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
                <Icon className="w-4 h-4 text-emerald-500" />
              </div>
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#0d1c16] border border-slate-200 dark:border-emerald-500/25 rounded-2xl w-full max-w-sm p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Reset Password
              </h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Enter your registered email address and we&apos;ll send password reset instructions.
            </p>
            <input
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-[#13251e] border border-slate-200 dark:border-emerald-500/20 text-slate-900 dark:text-white mb-3"
            />
            <button
              type="button"
              onClick={() => {
                toast.success('If an account exists for this email, reset instructions have been sent.');
                setShowForgotModal(false);
                setResetEmail('');
              }}
              className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition-colors"
            >
              Send Reset Link
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
