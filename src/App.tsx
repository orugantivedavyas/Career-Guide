import { useCallback, useEffect, useState } from 'react';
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
import { apiRequest, setAuthToken } from './lib/api';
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

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activePage, setActivePage] = useState<PageId>('landing');
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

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

  useEffect(() => {
    apiRequest<{ user: User }>('/api/auth/me')
      .then((res) => {
        if (res.user) {
          setUser(res.user);
          setActivePage('dashboard');
        }
      })
      .catch(() => {
        // Not signed in
      })
      .finally(() => {
        setCheckingSession(false);
      });
  }, []);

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
      // Errors handled at view level
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadWorkspaceData();
    }
  }, [user, loadWorkspaceData]);

  async function handleAuthSuccess(loggedUser: User, isNewRegistration = false) {
    setDemoError('');
    setUser(loggedUser);
    setActivePage(isNewRegistration ? 'onboarding' : 'dashboard');
  }

  async function handleDemoSignIn() {
    setDemoLoading(true);
    setDemoError('');
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/demo-login', {
        method: 'POST',
      });
      setAuthToken(res.token);
      setUser(res.user);
      setActivePage('dashboard');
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
    setAuthToken(null);
    setUser(null);
    setProfile(null);
    setRoadmap(null);
    setActivePage('landing');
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
          onNavigate={setActivePage}
          onAuthSuccess={handleAuthSuccess}
          onDemoSignIn={handleDemoSignIn}
          demoLoading={demoLoading}
          demoError={demoError}
        />
      );
    }
    return (
      <LandingPage
        onNavigate={setActivePage}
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
      onNavigate={setActivePage}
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
              onNavigate={setActivePage}
              onTaskToggle={handleDashboardTaskToggle}
              onAdjustSchedule={handleAdjustSchedule}
            />
          )}

          {activePage === 'onboarding' && (
            <OnboardingWizard
              initialProfile={profile}
              onProfileSaved={(updated) => setProfile(updated)}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'profile' && (
            <StudentProfilePage
              profile={profile}
              onProfileUpdated={(updated) => setProfile(updated)}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'discover' && (
            <CareerDiscoveryPage
              profile={profile}
              directions={directions}
              onDirectionsUpdated={(dirs) => setDirections(dirs)}
              onGoalSelectedAndRoadmapGenerated={loadWorkspaceData}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'compare' && <CareerComparisonPage directions={directions} />}

          {activePage === 'streams' && <StreamGuidancePage onNavigate={setActivePage} />}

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
              onNavigate={setActivePage}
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
