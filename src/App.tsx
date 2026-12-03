import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CareerDirection,
  HackathonItem,
  LearningResource,
  NotificationItem,
  NotificationPreferences,
  OpportunityItem,
  PageId,
  ProjectItem,
  Roadmap,
  RoadmapTask,
  StudentProfile,
  StudentSkill,
  StudyLog,
  User,
} from './types';
import { apiRequest, setAuthToken, setUnauthorizedHandler } from './lib/api';
import { LandingPage } from './components/LandingPage';
import { AuthPages } from './components/AuthPages';
import { AppShell } from './components/AppShell';
import { OnboardingWizard, StudentProfilePage } from './components/OnboardingAndProfile';
import { DashboardPage } from './components/DashboardPage';
import {
  CareerComparisonPage,
  CareerDiscoveryPage,
  StreamGuidancePage,
} from './components/DiscoveryAndStreams';
import { RoadmapPage, SkillGapPage } from './components/RoadmapAndSkills';
import { CoursesPage, ProjectsPage } from './components/ProjectsAndCourses';
import {
  ApplicationTrackerPage,
  HackathonsPage,
  InternshipsPage,
  SavedOpportunitiesPage,
} from './components/OpportunitiesPages';
import {
  AdminConsolePage,
  MentorPage,
  NotificationsPage,
  SettingsPrivacyPage,
} from './components/MentorAndAccountPages';

const PROTECTED_PAGES: PageId[] = [
  'dashboard',
  'onboarding',
  'profile',
  'discover',
  'compare',
  'streams',
  'roadmap',
  'skills',
  'projects',
  'courses',
  'hackathons',
  'internships',
  'saved',
  'applications',
  'mentor',
  'notifications',
  'settings',
  'admin',
];

const PUBLIC_PAGES: PageId[] = ['landing', 'login', 'signup'];

function pageToPath(page: PageId, editOnboarding = false): string {
  if (page === 'landing') return '/';
  if (page === 'onboarding' && editOnboarding) return '/onboarding?edit=1';
  return `/${page}`;
}

function parseLocation(): { page: PageId; editOnboarding: boolean; redirectTarget: PageId | null } {
  if (typeof window === 'undefined') {
    return { page: 'landing', editOnboarding: false, redirectTarget: null };
  }
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const editOnboarding = params.get('edit') === '1';

  const redirectRaw = params.get('redirect')?.replace(/^\/+/, '') as PageId | undefined;
  const redirectTarget =
    redirectRaw && PROTECTED_PAGES.includes(redirectRaw) ? redirectRaw : null;

  if (cleanPath === '/') return { page: 'landing', editOnboarding: false, redirectTarget };
  const slug = cleanPath.slice(1) as PageId;
  if (PUBLIC_PAGES.includes(slug) || PROTECTED_PAGES.includes(slug)) {
    return { page: slug, editOnboarding, redirectTarget };
  }
  return { page: 'landing', editOnboarding: false, redirectTarget };
}

export default function App() {
  const initialRoute = parseLocation();
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activePage, setActivePage] = useState<PageId>(initialRoute.page);
  const [editOnboardingMode, setEditOnboardingMode] = useState(initialRoute.editOnboarding);
  const pendingRedirectRef = useRef<PageId | null>(
    PROTECTED_PAGES.includes(initialRoute.page)
      ? initialRoute.page
      : initialRoute.redirectTarget
  );

  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');
  const [sessionNotice, setSessionNotice] = useState('');

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [directions, setDirections] = useState<CareerDirection[]>([]);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [skills, setSkills] = useState<StudentSkill[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [hackathons, setHackathons] = useState<HackathonItem[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences | null>(null);
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>([]);
  const [completedProjectsCount, setCompletedProjectsCount] = useState(0);
  const [totalTrackedProjectsCount, setTotalTrackedProjectsCount] = useState(5);
  const [completedCoursesCount, setCompletedCoursesCount] = useState(0);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  const navigate = useCallback(
    (nextPage: PageId, options?: { replace?: boolean; editOnboarding?: boolean }) => {
      const editMode = Boolean(options?.editOnboarding);
      const targetUrl = pageToPath(nextPage, editMode);
      if (typeof window !== 'undefined') {
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        if (currentUrl !== targetUrl) {
          if (options?.replace) {
            window.history.replaceState(null, '', targetUrl);
          } else {
            window.history.pushState(null, '', targetUrl);
          }
        }
      }
      setEditOnboardingMode(editMode);
      setActivePage(nextPage);
    },
    []
  );

  const clearWorkspaceState = useCallback(() => {
    setProfile(null);
    setDirections([]);
    setRoadmap(null);
    setSkills([]);
    setProjects([]);
    setResources([]);
    setHackathons([]);
    setOpportunities([]);
    setNotifications([]);
    setNotifPrefs(null);
    setStudyLogs([]);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      const current = parseLocation().page;
      if (PROTECTED_PAGES.includes(current)) {
        pendingRedirectRef.current = current;
      }
      setUser(null);
      clearWorkspaceState();
      setSessionNotice(msg);
      if (typeof window !== 'undefined') {
        const loginUrl = pendingRedirectRef.current
          ? `/login?redirect=${encodeURIComponent('/' + pendingRedirectRef.current)}`
          : '/login';
        window.history.replaceState(null, '', loginUrl);
      }
      setActivePage('login');
    });
    return () => setUnauthorizedHandler(null);
  }, [clearWorkspaceState]);

  useEffect(() => {
    apiRequest<{ user: User }>('/api/auth/me')
      .then((res) => {
        if (res.user) {
          setUser(res.user);
          const target =
            pendingRedirectRef.current ||
            (PROTECTED_PAGES.includes(initialRoute.page) ? initialRoute.page : 'dashboard');
          pendingRedirectRef.current = null;
          navigate(target, { replace: true, editOnboarding: initialRoute.editOnboarding });
        }
      })
      .catch(() => {
        if (PROTECTED_PAGES.includes(initialRoute.page)) {
          pendingRedirectRef.current = initialRoute.page;
          if (typeof window !== 'undefined') {
            window.history.replaceState(
              null,
              '',
              `/login?redirect=${encodeURIComponent('/' + initialRoute.page)}`
            );
          }
          setActivePage('login');
        }
      })
      .finally(() => {
        setCheckingSession(false);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle browser back / forward navigation while enforcing route protection
  useEffect(() => {
    function handlePopState() {
      const loc = parseLocation();
      if (!user) {
        if (PROTECTED_PAGES.includes(loc.page)) {
          pendingRedirectRef.current = loc.page;
          window.history.replaceState(
            null,
            '',
            `/login?redirect=${encodeURIComponent('/' + loc.page)}`
          );
          setActivePage('login');
          return;
        }
        setActivePage(loc.page);
        return;
      }

      if (PUBLIC_PAGES.includes(loc.page)) {
        navigate('dashboard', { replace: true });
        return;
      }
      if (loc.page === 'onboarding' && profile?.onboardingCompleted && !loc.editOnboarding) {
        navigate('dashboard', { replace: true });
        return;
      }
      setEditOnboardingMode(loc.editOnboarding);
      setActivePage(loc.page);
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user, profile?.onboardingCompleted, navigate]);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingWorkspace(true);
    try {
      const [
        dashRes,
        careersRes,
        skillsRes,
        projectsRes,
        resourcesRes,
        hackRes,
        oppRes,
        notifRes,
      ] = await Promise.all([
        apiRequest<{
          profile: StudentProfile | null;
          roadmap: Roadmap | null;
          completedProjectsCount: number;
          totalTrackedProjectsCount: number;
          completedCoursesCount: number;
          studyLogs: StudyLog[];
        }>('/api/dashboard'),
        apiRequest<{ directions: CareerDirection[] }>('/api/careers'),
        apiRequest<{ skills: StudentSkill[] }>('/api/skills'),
        apiRequest<{ projects: ProjectItem[] }>('/api/projects'),
        apiRequest<{ resources: LearningResource[] }>('/api/resources'),
        apiRequest<{ hackathons: HackathonItem[] }>('/api/hackathons'),
        apiRequest<{ opportunities: OpportunityItem[] }>('/api/opportunities'),
        apiRequest<{
          notifications: NotificationItem[];
          preferences: NotificationPreferences;
        }>('/api/notifications'),
      ]);

      setProfile(dashRes.profile);
      setRoadmap(dashRes.roadmap);
      setCompletedProjectsCount(dashRes.completedProjectsCount);
      setTotalTrackedProjectsCount(dashRes.totalTrackedProjectsCount);
      setCompletedCoursesCount(dashRes.completedCoursesCount);
      setStudyLogs(dashRes.studyLogs);
      setDirections(careersRes.directions);
      setSkills(skillsRes.skills);
      setProjects(projectsRes.projects);
      setResources(resourcesRes.resources);
      setHackathons(hackRes.hackathons);
      setOpportunities(oppRes.opportunities);
      setNotifications(notifRes.notifications);
      setNotifPrefs(notifRes.preferences);
    } catch {
      // Errors handled via unauthorized handler or view level
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadWorkspaceData();
    }
  }, [user, loadWorkspaceData]);

  // Enforce onboarding routing rules once profile loads
  useEffect(() => {
    if (!user || !profile) return;
    if (profile.onboardingCompleted && activePage === 'onboarding' && !editOnboardingMode) {
      navigate('dashboard', { replace: true });
    }
  }, [user, profile, activePage, editOnboardingMode, navigate]);

  function handleNavigate(page: PageId) {
    if (!user) {
      if (PROTECTED_PAGES.includes(page)) {
        pendingRedirectRef.current = page;
        if (typeof window !== 'undefined') {
          window.history.pushState(null, '', `/login?redirect=${encodeURIComponent('/' + page)}`);
        }
        setActivePage('login');
        return;
      }
      navigate(page);
      return;
    }

    if (PUBLIC_PAGES.includes(page)) {
      navigate('dashboard');
      return;
    }

    if (page === 'onboarding') {
      navigate('onboarding', { editOnboarding: Boolean(profile?.onboardingCompleted) });
      return;
    }

    navigate(page);
  }

  async function handleAuthSuccess(loggedUser: User, isNewRegistration = false) {
    setDemoError('');
    setSessionNotice('');
    setUser(loggedUser);
    const redirectTarget = pendingRedirectRef.current;
    pendingRedirectRef.current = null;
    if (isNewRegistration) {
      navigate('onboarding', { replace: true });
    } else if (redirectTarget && redirectTarget !== 'onboarding') {
      navigate(redirectTarget, { replace: true });
    } else {
      navigate('dashboard', { replace: true });
    }
  }

  async function handleDemoSignIn() {
    setDemoLoading(true);
    setDemoError('');
    setSessionNotice('');
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/demo-login', {
        method: 'POST',
      });
      setAuthToken(res.token);
      setUser(res.user);
      const redirectTarget = pendingRedirectRef.current;
      pendingRedirectRef.current = null;
      navigate(redirectTarget && redirectTarget !== 'onboarding' ? redirectTarget : 'dashboard', {
        replace: true,
      });
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Demo sign-in failed. Please try again.');
    } finally {
      setDemoLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    }
    pendingRedirectRef.current = null;
    setAuthToken(null);
    setUser(null);
    clearWorkspaceState();
    setSessionNotice('');
    navigate('login', { replace: true });
  }

  async function handleDashboardTaskToggle(task: RoadmapTask) {
    const nextStatus = task.status === 'completed' ? 'not_started' : 'completed';
    const res = await apiRequest<{ roadmap: Roadmap }>(`/api/roadmap/tasks/${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    setRoadmap(res.roadmap);
    const dashRes = await apiRequest<{ studyLogs: StudyLog[] }>('/api/dashboard');
    setStudyLogs(dashRes.studyLogs);
  }

  async function handleAdjustSchedule(minutes: number) {
    const res = await apiRequest<{ roadmap: Roadmap; dailyMinutes: number }>('/api/roadmap/schedule', {
      method: 'PATCH',
      body: JSON.stringify({ dailyMinutes: minutes }),
    });
    if (res.roadmap) setRoadmap(res.roadmap);
    setProfile((prev) => (prev ? { ...prev, dailyStudyMinutes: res.dailyMinutes } : prev));
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#FAF9FC] flex items-center justify-center p-6 text-sm text-[#44474E]">
        Loading Career Guide...
      </div>
    );
  }

  if (!user) {
    if (activePage === 'login' || activePage === 'signup') {
      return (
        <AuthPages
          mode={activePage}
          onNavigate={handleNavigate}
          onAuthSuccess={handleAuthSuccess}
          onDemoSignIn={handleDemoSignIn}
          demoLoading={demoLoading}
          demoError={demoError}
          sessionNotice={sessionNotice}
        />
      );
    }
    return (
      <LandingPage
        onNavigate={handleNavigate}
        onDemoSignIn={handleDemoSignIn}
        demoLoading={demoLoading}
        demoError={demoError}
      />
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AppShell
      user={user}
      profile={profile}
      activePage={activePage}
      unreadNotifications={unreadCount}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      {loadingWorkspace && !profile ? (
        <div className="p-8 bg-white border border-[#C4C6CF] rounded-xl text-sm text-[#44474E]">
          Loading your Career Guide workspace...
        </div>
      ) : (
        <>
          {activePage === 'dashboard' && (
            <DashboardPage
              profile={profile}
              roadmap={roadmap}
              skills={skills}
              completedProjectsCount={completedProjectsCount}
              totalTrackedProjectsCount={totalTrackedProjectsCount}
              completedCoursesCount={completedCoursesCount}
              studyLogs={studyLogs}
              hackathons={hackathons}
              opportunities={opportunities}
              onNavigate={handleNavigate}
              onTaskToggle={handleDashboardTaskToggle}
              onAdjustSchedule={handleAdjustSchedule}
            />
          )}

          {activePage === 'onboarding' && (
            <OnboardingWizard
              userId={user.id}
              initialProfile={profile}
              onProfileSaved={(updated) => setProfile(updated)}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'profile' && (
            <StudentProfilePage
              user={user}
              profile={profile}
              onProfileUpdated={(updated) => setProfile(updated)}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'discover' && (
            <CareerDiscoveryPage
              profile={profile}
              directions={directions}
              onDirectionsUpdated={(dirs) => setDirections(dirs)}
              onGoalSelectedAndRoadmapGenerated={loadWorkspaceData}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'compare' && <CareerComparisonPage directions={directions} />}

          {activePage === 'streams' && <StreamGuidancePage onNavigate={handleNavigate} />}

          {activePage === 'roadmap' && (
            <RoadmapPage
              profile={profile}
              roadmap={roadmap}
              onRoadmapUpdated={(next) => {
                setRoadmap(next);
                loadWorkspaceData();
              }}
            />
          )}

          {activePage === 'skills' && (
            <SkillGapPage
              profile={profile}
              skills={skills}
              onSkillsUpdated={loadWorkspaceData}
            />
          )}

          {activePage === 'projects' && (
            <ProjectsPage
              profile={profile}
              projects={projects}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activePage === 'courses' && (
            <CoursesPage resources={resources} onRefresh={loadWorkspaceData} />
          )}

          {activePage === 'hackathons' && (
            <HackathonsPage hackathons={hackathons} onRefresh={loadWorkspaceData} />
          )}

          {activePage === 'internships' && (
            <InternshipsPage opportunities={opportunities} onRefresh={loadWorkspaceData} />
          )}

          {activePage === 'saved' && (
            <SavedOpportunitiesPage
              resources={resources}
              hackathons={hackathons}
              opportunities={opportunities}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activePage === 'applications' && (
            <ApplicationTrackerPage
              opportunities={opportunities}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activePage === 'mentor' && (
            <MentorPage
              profile={profile}
              roadmap={roadmap}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'notifications' && (
            <NotificationsPage
              notifications={notifications}
              preferences={notifPrefs}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPrivacyPage
              user={user}
              onAccountDeleted={handleLogout}
            />
          )}

          {activePage === 'admin' && (
            <AdminConsolePage
              onRoleUpgraded={(nextUser, nextToken) => {
                setAuthToken(nextToken);
                setUser(nextUser);
              }}
            />
          )}
        </>
      )}
    </AppShell>
  );
}
