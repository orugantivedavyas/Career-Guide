import { useState, type ReactNode } from 'react';
import {
  Compass,
  LayoutDashboard,
  Route,
  BarChart3,
  Code2,
  BookOpen,
  Trophy,
  Briefcase,
  Sparkles,
  Scale,
  GraduationCap,
  Bookmark,
  ClipboardList,
  Bell,
  UserCheck,
  Settings,
  Shield,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import type { PageId, StudentProfile, User } from '../types';

interface AppShellProps {
  user: User;
  profile: StudentProfile | null;
  activePage: PageId;
  unreadNotifications: number;
  onNavigate: (page: PageId) => void;
  onLogout: () => void;
  children: ReactNode;
}

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function AppShell({
  user,
  profile,
  activePage,
  unreadNotifications,
  onNavigate,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryNav: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'discover', label: 'Career Discovery', icon: Compass },
    { id: 'compare', label: 'Career Comparison', icon: Scale },
    { id: 'streams', label: 'Stream Guidance', icon: GraduationCap },
    { id: 'roadmap', label: 'My Roadmap', icon: Route },
    { id: 'skills', label: 'Skill Gap Analyzer', icon: BarChart3 },
    { id: 'projects', label: 'Projects', icon: Code2 },
    { id: 'courses', label: 'Courses & Resources', icon: BookOpen },
    { id: 'hackathons', label: 'Hackathons', icon: Trophy },
    { id: 'internships', label: 'Internships & Jobs', icon: Briefcase },
    { id: 'saved', label: 'Saved Opportunities', icon: Bookmark },
    { id: 'applications', label: 'Application Tracker', icon: ClipboardList },
    { id: 'mentor', label: 'AI Career Mentor', icon: Sparkles },
  ];

  const secondaryNav: NavItem[] = [
    { id: 'onboarding', label: 'Onboarding Wizard', icon: UserCheck },
    { id: 'profile', label: 'Student Profile', icon: UserCheck },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
    { id: 'settings', label: 'Settings & Privacy', icon: Settings },
    { id: 'admin', label: 'Admin Console', icon: Shield },
  ];

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('') || 'ST';

  const stageSubtitle = profile?.streamOrMajor
    ? `${profile.streamOrMajor}`
    : profile?.educationLevel || 'Student Account';

  function handleSelect(id: PageId) {
    onNavigate(id);
    setMobileOpen(false);
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FAF9FC] text-[#1B1B1E]">
      {/* Mobile Top Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-[#0F294A] text-white border-b border-[#1E3A63]">
        <div className="flex items-center gap-2.5">
          <Compass className="w-5 h-5 text-[#B0C8F1]" aria-hidden="true" />
          <span className="font-headline text-base font-semibold whitespace-nowrap">Career Guide</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-white hover:bg-[#1E3A63] cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Persistent Deep Navy Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'flex' : 'hidden'
        } md:flex md:w-64 md:shrink-0 flex-col justify-between bg-[#0F294A] text-white p-4 md:sticky md:top-0 md:h-screen overflow-y-auto`}
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <Compass className="w-6 h-6 text-[#B0C8F1] shrink-0" aria-hidden="true" />
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-base font-bold text-white whitespace-nowrap">
                Career Guide
              </span>
              <span className="text-xs text-[#B0C8F1] truncate">Career Companion</span>
            </div>
          </div>

          <nav aria-label="Workspace navigation" className="flex flex-col gap-0.5">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0369A1] text-white'
                      : 'text-[#EBF1FF] hover:bg-[#1E3A63]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[#1E3A63] flex flex-col gap-0.5">
            {secondaryNav.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0369A1] text-white'
                      : 'text-[#B0C8F1] hover:bg-[#1E3A63] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span className="font-mono text-[11px] tabular-nums bg-[#0369A1] text-white px-1.5 py-0.5 rounded">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* User Profile Footer */}
        <div className="flex flex-col gap-3 pt-4 mt-4 border-t border-[#1E3A63]">
          <button
            type="button"
            onClick={() => handleSelect('profile')}
            className="flex items-center gap-3 px-2 text-left hover:opacity-90 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#0369A1] text-white flex items-center justify-center font-headline text-xs font-bold shrink-0">
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-white truncate">{user.fullName}</span>
              <span className="text-xs text-[#B0C8F1] truncate">{stageSubtitle}</span>
            </div>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#EBF1FF] hover:bg-[#1E3A63] cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 p-5 sm:p-6 lg:p-8">
        <div className="max-w-[1280px] mx-auto">{children}</div>
      </main>
    </div>
  );
}
