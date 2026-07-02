import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  BarChart3,
  Users,
  Flame,
  Trophy,
  MessageSquare,
  Brain,
  Search,
  Download,
  Upload,
  Zap,
  Settings,
  Menu,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useSession } from '../hooks/useSession';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/participants', label: 'Profiles', icon: Users },
  { path: '/insights', label: 'AI Insights', icon: Brain },
  { path: '/roasts', label: 'Roast Mode 🔥', icon: Flame },
  { path: '/awards', label: 'Awards 🏆', icon: Trophy },
  { path: '/timeline', label: 'Timeline', icon: MessageSquare },
  { path: '/search', label: 'Search', icon: Search },
  { path: '/export', label: 'Export PDF', icon: Download },
];

export default function Layout() {
  const { sessionId, filename, participantCount, messageCount } = useSession();
  const navigate = useNavigate();
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    axios.get('/api/settings/status').then(r => setAiReady(r.data.ai_configured)).catch(() => {});
  }, []);

  if (!sessionId) {
    navigate('/');
    return null;
  }

  return (
    <div className="flex min-h-screen md:h-screen overflow-hidden" style={{ background: 'var(--color-bg)' }}>
      {/* Mobile top bar */}
      <div
        className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 py-3"
        style={{ background: 'rgba(13, 13, 26, 0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--color-border)' }}
      >
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="p-2 rounded-xl"
          style={{ border: '1px solid var(--color-border)', background: 'rgba(22, 22, 42, 0.7)', color: 'var(--color-text)' }}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-base flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6C63FF, #FF6584)' }}
          >
            🔥
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text)' }}>
              ChatRoast AI
            </p>
            {filename && (
              <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }} title={filename}>
                {filename}
              </p>
            )}
          </div>
        </div>
        <div className="w-10" />
      </div>

      {/* Mobile drawer overlay */}
      {mobileNavOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0"
            style={{ background: 'rgba(0,0,0,0.55)' }}
            onClick={() => setMobileNavOpen(false)}
          />
          <motion.aside
            initial={{ x: -320 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="absolute left-0 top-0 bottom-0 w-72 max-w-[85vw] flex flex-col"
            style={{
              background: 'var(--color-bg-card)',
              borderRight: '1px solid var(--color-border)',
            }}
          >
            <div className="p-4 flex items-center justify-between border-b" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #6C63FF, #FF6584)' }}
                >
                  🔥
                </div>
                <div className="min-w-0">
                  <h1 className="font-bold text-sm truncate" style={{ color: 'var(--color-text)' }}>
                    ChatRoast AI
                  </h1>
                  <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    Chat Analyzer
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 rounded-xl"
                style={{ border: '1px solid var(--color-border)', background: 'rgba(22, 22, 42, 0.7)', color: 'var(--color-text)' }}
                aria-label="Close navigation"
              >
                <X size={18} />
              </button>
            </div>

            {/* Session Info */}
            {filename && (
              <div
                className="mx-4 mt-4 p-3 rounded-xl"
                style={{
                  background: 'rgba(108, 99, 255, 0.08)',
                  border: '1px solid rgba(108, 99, 255, 0.2)',
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Zap size={12} className="text-purple-400" />
                  <span className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
                    Active Session
                  </span>
                </div>
                <p
                  className="text-xs font-semibold truncate"
                  style={{ color: 'var(--color-text)' }}
                  title={filename}
                >
                  {filename}
                </p>
                <div className="flex gap-3 mt-1">
                  <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    {messageCount.toLocaleString()} msgs
                  </span>
                  <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    {participantCount} people
                  </span>
                </div>
              </div>
            )}

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto py-4 px-3 no-scrollbar">
              {navItems.map(({ path, label, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'gradient-primary text-white shadow-lg'
                        : 'hover:bg-opacity-50'
                    }`
                  }
                  style={({ isActive }) =>
                    isActive
                      ? {}
                      : { color: 'var(--color-text-muted)' }
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={16} style={{ color: isActive ? 'white' : 'var(--color-text-muted)' }} />
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            {/* Footer Actions */}
            <div className="p-4 border-t space-y-2" style={{ borderColor: 'var(--color-border)' }}>
              <NavLink
                to="/settings"
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive ? 'gradient-primary text-white shadow-lg' : ''
                  }`
                }
                style={({ isActive }) => isActive ? {} : { color: 'var(--color-text-muted)' }}
              >
                {({ isActive }) => (
                  <>
                    <Settings size={16} style={{ color: isActive ? 'white' : 'var(--color-text-muted)' }} />
                    <span className="flex-1">AI Settings</span>
                    {aiReady !== null && (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: aiReady ? '#43E97B' : '#FF9F43' }}
                        title={aiReady ? 'AI configured' : 'API key needed'}
                      />
                    )}
                  </>
                )}
              </NavLink>

              <button
                onClick={() => { setMobileNavOpen(false); navigate('/'); }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all hover:bg-opacity-80"
                style={{
                  color: 'var(--color-text-muted)',
                  background: 'rgba(255, 101, 132, 0.08)',
                  border: '1px solid rgba(255, 101, 132, 0.2)',
                }}
              >
                <Upload size={14} />
                New Upload
              </button>
            </div>
          </motion.aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <motion.aside
        initial={{ x: -280 }}
        animate={{ x: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="hidden md:flex w-64 flex-shrink-0 flex-col h-full"
        style={{
          background: 'var(--color-bg-card)',
          borderRight: '1px solid var(--color-border)',
        }}
      >
        {/* Logo */}
        <div className="p-6 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
              style={{ background: 'linear-gradient(135deg, #6C63FF, #FF6584)' }}
            >
              🔥
            </div>
            <div>
              <h1 className="font-bold text-sm" style={{ color: 'var(--color-text)' }}>
                ChatRoast AI
              </h1>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                Chat Analyzer
              </p>
            </div>
          </div>
        </div>

        {/* Session Info */}
        {filename && (
          <div
            className="mx-4 mt-4 p-3 rounded-xl"
            style={{
              background: 'rgba(108, 99, 255, 0.08)',
              border: '1px solid rgba(108, 99, 255, 0.2)',
            }}
          >
            <div className="flex items-center gap-2 mb-2">
              <Zap size={12} className="text-purple-400" />
              <span className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
                Active Session
              </span>
            </div>
            <p
              className="text-xs font-semibold truncate"
              style={{ color: 'var(--color-text)' }}
              title={filename}
            >
              {filename}
            </p>
            <div className="flex gap-3 mt-1">
              <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                {messageCount.toLocaleString()} msgs
              </span>
              <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                {participantCount} people
              </span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 no-scrollbar">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'gradient-primary text-white shadow-lg'
                    : 'hover:bg-opacity-50'
                }`
              }
              style={({ isActive }) =>
                isActive
                  ? {}
                  : { color: 'var(--color-text-muted)' }
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={16} style={{ color: isActive ? 'white' : 'var(--color-text-muted)' }} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer Actions */}
        <div className="p-4 border-t space-y-2" style={{ borderColor: 'var(--color-border)' }}>
          {/* Settings link with AI status indicator */}
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive ? 'gradient-primary text-white shadow-lg' : ''
              }`
            }
            style={({ isActive }) => isActive ? {} : { color: 'var(--color-text-muted)' }}
          >
            {({ isActive }) => (
              <>
                <Settings size={16} style={{ color: isActive ? 'white' : 'var(--color-text-muted)' }} />
                <span className="flex-1">AI Settings</span>
                {aiReady !== null && (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: aiReady ? '#43E97B' : '#FF9F43' }}
                    title={aiReady ? 'AI configured' : 'API key needed'}
                  />
                )}
              </>
            )}
          </NavLink>

          <button
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all hover:bg-opacity-80"
            style={{
              color: 'var(--color-text-muted)',
              background: 'rgba(255, 101, 132, 0.08)',
              border: '1px solid rgba(255, 101, 132, 0.2)',
            }}
          >
            <Upload size={14} />
            New Upload
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pt-14 md:pt-0">
        <Outlet />
      </main>
    </div>
  );
}
