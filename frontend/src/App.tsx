import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Sprout, LogOut } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import Dashboard from './pages/Dashboard';
import AuthPage from './pages/AuthPage';
import ThemeToggle from './components/ThemeToggle';
import Chatbot from './components/Chatbot';
import type { FarmChatContext } from './services/api';
import { useTranslation } from 'react-i18next';

export type NavSection =
  | 'dashboard'
  | 'crop-analysis'
  | 'soil-database'
  | 'water-budget'
  | 'historical-records'
  | 'reports';

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'crop-analysis', label: 'Crop Analysis' },
  { id: 'soil-database', label: 'Soil Database' },
  { id: 'water-budget', label: 'Water Budget' },
  { id: 'historical-records', label: 'Historical Records' },
  { id: 'reports', label: 'Reports' },
];

function App() {
  const { t, i18n } = useTranslation();
  const [isAuthenticated, setIsAuthenticated] = useState(
    !!(sessionStorage.getItem('access_token') || localStorage.getItem('access_token'))
  );
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [farmContext, setFarmContext] = useState<FarmChatContext>({});

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    // Proactively pre-warm backend the second the app mounts
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    fetch(`${apiUrl}/health/`, { method: 'GET' }).catch(() => {});
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('refresh_token');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setIsAuthenticated(false);
    toast.success('You have successfully logged out.', { icon: '👋' });
  };

  if (!isAuthenticated) {
    return (
      <div className={`min-h-screen flex flex-col bg-stone-100 dark:bg-[#0a0a0a] transition-colors duration-300 relative overflow-hidden ${isDarkMode ? 'dark' : ''}`}>
        <div className="relative z-10 flex-1 flex flex-col">
          {/* Top Right Theme Toggle and Language Switcher for Auth Page */}
          <div className="absolute top-6 right-6 z-[100] cursor-pointer flex items-center gap-4 pointer-events-auto">
            <select
              className="bg-white/80 dark:bg-stone-900/80 border border-stone-300 dark:border-stone-700 rounded-lg text-sm px-2 py-1 outline-none text-stone-700 dark:text-stone-300 cursor-pointer backdrop-blur-sm"
              value={i18n.language}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
            >
              <option value="en" className="dark:bg-stone-900">English</option>
              <option value="hi" className="dark:bg-stone-900">हिंदी</option>
              <option value="mr" className="dark:bg-stone-900">मराठी</option>
              <option value="pa" className="dark:bg-stone-900">ਪੰਜਾਬੀ</option>
            </select>
            <ThemeToggle isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
          </div>

          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: isDarkMode ? '#1c1917' : '#fff',
                color: isDarkMode ? '#fff' : '#1c1917',
                border: isDarkMode ? '1px solid #44403c' : '1px solid #e7e5e4',
              },
            }}
          />
          <Routes>
            <Route path="/auth" element={<AuthPage setIsAuthenticated={setIsAuthenticated} isDarkMode={isDarkMode} />} />
            <Route path="/auth/login" element={<AuthPage setIsAuthenticated={setIsAuthenticated} isDarkMode={isDarkMode} initialMode="login" />} />
            <Route path="/auth/signup" element={<AuthPage setIsAuthenticated={setIsAuthenticated} isDarkMode={isDarkMode} initialMode="signup" />} />
            <Route path="*" element={<Navigate to="/auth" />} />
          </Routes>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col min-h-screen bg-slate-50 dark:bg-[#090e17] text-slate-900 dark:text-slate-100 transition-colors duration-300 relative ${isDarkMode ? 'dark' : ''}`}>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: isDarkMode ? '#131b26' : '#fff',
            color: isDarkMode ? '#f1f5f9' : '#0f172a',
            border: isDarkMode ? '1px solid #1e293b' : '1px solid #e2e8f0',
          },
        }}
      />

      {/* Top Header */}
      <header className="h-16 bg-white/90 dark:bg-[#0d1420]/95 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between px-4 sm:px-6 lg:px-8 flex-shrink-0 sticky top-0 z-40">
        {/* Left: Brand + Nav Tabs */}
        <div className="flex items-center gap-6 lg:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => setActiveSection('dashboard')}
            className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
          >
            <div className="bg-emerald-500/15 border border-emerald-500/30 p-1.5 rounded-lg group-hover:scale-105 transition-transform">
              <Sprout className="w-5 h-5 text-emerald-500" />
            </div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white font-serif whitespace-nowrap">
              {t('app_title')}
            </h1>
          </button>

          <nav className="hidden md:flex items-center gap-1 lg:gap-2 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`relative px-3 py-5 text-xs lg:text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-emerald-500 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <select
            className="bg-slate-100 dark:bg-[#131b26] border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs sm:text-sm px-2.5 py-1.5 outline-none text-slate-700 dark:text-slate-200 cursor-pointer"
            value={i18n.language}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
          >
            <option value="en" className="dark:bg-[#131b26]">English</option>
            <option value="hi" className="dark:bg-[#131b26]">हिंदी</option>
            <option value="mr" className="dark:bg-[#131b26]">मराठी</option>
            <option value="pa" className="dark:bg-[#131b26]">ਪੰਜਾਬੀ</option>
          </select>

          <ThemeToggle isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">{t('logout')}</span>
          </button>

          <div className="h-8 w-8 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-xs font-bold">
            U
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        <Routes>
          <Route
            path="/"
            element={
              <Dashboard
                isDarkMode={isDarkMode}
                activeSection={activeSection}
                onSelectSection={setActiveSection}
                onContextChange={setFarmContext}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>

      {/* Global Chatbot */}
      <Chatbot farmContext={farmContext} />
    </div>
  );
}

export default App;
