import { useState, type FormEvent } from 'react';
import {
  Route,
  CheckCircle2,
  Code2,
  BookOpen,
  Sparkles,
  X,
  ExternalLink,
} from 'lucide-react';
import type {
  HackathonItem,
  OpportunityItem,
  PageId,
  Roadmap,
  RoadmapTask,
  StudentProfile,
  StudentSkill,
  StudyLog,
} from '../types';
import { apiRequest, safeExternalHref } from '../lib/api';

interface DashboardPageProps {
  profile: StudentProfile | null;
  roadmap: Roadmap | null;
  skills: StudentSkill[];
  completedProjectsCount: number;
  totalTrackedProjectsCount: number;
  completedCoursesCount: number;
  studyLogs: StudyLog[];
  hackathons: HackathonItem[];
  opportunities: OpportunityItem[];
  onNavigate: (page: PageId) => void;
  onTaskToggle: (task: RoadmapTask) => Promise<void>;
  onAdjustSchedule: (minutes: number) => Promise<void>;
}

export function DashboardPage({
  profile,
  roadmap,
  skills,
  completedProjectsCount,
  totalTrackedProjectsCount,
  completedCoursesCount,
  studyLogs,
  hackathons,
  opportunities,
  onNavigate,
  onTaskToggle,
  onAdjustSchedule,
}: DashboardPageProps) {
  const [mentorModalOpen, setMentorModalOpen] = useState(false);
  const [mentorInput, setMentorInput] = useState('');
  const [mentorReply, setMentorReply] = useState(
    'Ask me to adjust your daily study schedule, explain why a skill matters, or recommend your next milestone.'
  );
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorError, setMentorError] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [togglingTaskId, setTogglingTaskId] = useState<number | null>(null);

  const tasks = roadmap?.tasks || [];
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const totalTasks = tasks.length;
  const pct = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

  const activeTask =
    tasks.find((t) => t.status === 'in_progress') ||
    tasks.find((t) => t.status === 'not_started') ||
    tasks[0] ||
    null;

  const currentPhaseLabel = activeTask ? activeTask.phaseTitle : 'Getting Started';

  const dailyPlanTasks = tasks.filter((t) => t.status !== 'blocked').slice(0, 4);
  const dailyDoneCount = dailyPlanTasks.filter((t) => t.status === 'completed').length;

  const acquiredSkills = skills.filter(
    (s) => s.status === 'demonstrated' || s.status === 'practised'
  );

  // Weekly chart bars (last 7 days or seeded logs)
  const chartDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const recentLogs = studyLogs.slice(0, 7).reverse();
  const totalWeeklyMinutes = recentLogs.reduce((sum, l) => sum + l.minutes, 0);
  const maxMinutes = Math.max(60, ...recentLogs.map((l) => l.minutes));

  const savedHackathons = hackathons.filter((h) => h.savedStatus).slice(0, 2);
  const displayHackathons =
    savedHackathons.length > 0 ? savedHackathons : hackathons.slice(0, 2);

  const trackedOpps = opportunities.filter((o) => o.applicationStatus).slice(0, 2);
  const displayOpps = trackedOpps.length > 0 ? trackedOpps : opportunities.slice(0, 2);

  async function handleQuickMentorSubmit(e: FormEvent) {
    e.preventDefault();
    const q = mentorInput.trim();
    if (!q) return;
    setMentorLoading(true);
    setMentorError('');
    try {
      const res = await apiRequest<{ reply: string }>('/api/mentor/chat', {
        method: 'POST',
        body: JSON.stringify({ message: q }),
      });
      setMentorReply(res.reply);
      setMentorInput('');
    } catch (err) {
      setMentorError(err instanceof Error ? err.message : 'Mentor request failed.');
    } finally {
      setMentorLoading(false);
    }
  }

  async function handleQuickAdjust30() {
    setAdjusting(true);
    setActionError('');
    try {
      await onAdjustSchedule(30);
      setMentorReply(
        'Your roadmap schedule has been updated to 30 mins/day. Focus on one small task per day to stay consistent.'
      );
      setMentorModalOpen(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update schedule.');
    } finally {
      setAdjusting(false);
    }
  }

  async function handleTaskCheckboxToggle(task: RoadmapTask) {
    setTogglingTaskId(task.id);
    setActionError('');
    try {
      await onTaskToggle(task);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update task status.');
    } finally {
      setTogglingTaskId(null);
    }
  }

  function skillPercent(status: StudentSkill['status']): number {
    switch (status) {
      case 'demonstrated':
        return 95;
      case 'practised':
        return 75;
      case 'learning':
        return 45;
      default:
        return 10;
    }
  }

  function skillColor(status: StudentSkill['status']): string {
    switch (status) {
      case 'demonstrated':
        return 'bg-[#047857]';
      case 'practised':
        return 'bg-[#0369A1]';
      case 'learning':
        return 'bg-[#B45309]';
      default:
        return 'bg-[#C4C6CF]';
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-[#C4C6CF]">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-[28px] font-bold text-[#1B1B1E]">
              Progress Dashboard
            </h1>
            <span className="text-xs font-medium text-[#0C4A6E] bg-[#E0F2FE] px-2.5 py-1 rounded">
              {currentPhaseLabel}
            </span>
          </div>
          <p className="text-sm text-[#44474E]">
            Career Goal:{' '}
            <strong className="font-semibold text-[#1B1B1E]">
              {roadmap?.careerGoal || profile?.longTermGoal || 'Not selected yet'}
            </strong>{' '}
            · {profile?.dailyStudyMinutes || 30} mins/day ·{' '}
            {(profile?.monthlyBudgetInr ?? 0) === 0
              ? 'Free resources prioritized'
              : `Budget INR ${profile?.monthlyBudgetInr}/mo`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-white text-[#1B1B1E] border border-[#C4C6CF] text-sm font-medium hover:bg-[#F5F3F6] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            View Full Roadmap
          </button>
          <button
            type="button"
            onClick={() => setMentorModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0369A1] text-white text-sm font-medium hover:bg-[#0C4A6E] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Ask AI Mentor</span>
          </button>
        </div>
      </header>

      {actionError && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {actionError}
        </div>
      )}

      {/* Top 4-Column KPI Strip */}
      <section aria-label="Key progress metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="h-full bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#44474E]">Overall roadmap progress</span>
            <span className="w-8 h-8 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] flex items-center justify-center shrink-0">
              <Route className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold text-[#1B1B1E] tabular-nums">{pct}%</span>
              <span className="font-mono text-xs text-[#44474E] tabular-nums">
                {completedTasks.length} / {totalTasks} tasks
              </span>
            </div>
            <div className="w-full h-2 bg-[#EFEDF1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0369A1] rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </article>

        <article className="h-full bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#44474E]">Skills practised &amp; demonstrated</span>
            <span className="w-8 h-8 rounded-lg bg-[#D1FAE5] text-[#064E3B] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <span className="text-2xl font-bold text-[#1B1B1E] tabular-nums">
              {acquiredSkills.length} / {Math.max(skills.length, 1)}
            </span>
            <p className="text-xs text-[#44474E] truncate">
              {acquiredSkills.length > 0
                ? acquiredSkills.slice(0, 3).map((s) => s.skillName.split(' ')[0]).join(', ')
                : 'Log your first skill in Skill Gap Analyzer'}
            </p>
          </div>
        </article>

        <article className="h-full bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#44474E]">Projects completed</span>
            <span className="w-8 h-8 rounded-lg bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center shrink-0">
              <Code2 className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <span className="text-2xl font-bold text-[#1B1B1E] tabular-nums">
              {completedProjectsCount} / {totalTrackedProjectsCount}
            </span>
            <p className="text-xs text-[#44474E]">Explore milestone-guided projects</p>
          </div>
        </article>

        <article className="h-full bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#44474E]">Courses completed</span>
            <span className="w-8 h-8 rounded-lg bg-[#E0E7FF] text-[#312E81] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <span className="text-2xl font-bold text-[#1B1B1E] tabular-nums">
              {completedCoursesCount}
            </span>
            <p className="text-xs text-[#44474E]">Verified free &amp; official tracks</p>
          </div>
        </article>
      </section>

      {/* Middle 12-Col Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <article className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#1B1B1E]">Today&apos;s learning plan</h2>
                <p className="text-xs text-[#44474E]">
                  Sized for your {profile?.dailyStudyMinutes || 30} mins/day schedule
                </p>
              </div>
              <span className="font-mono text-xs text-[#0C4A6E] bg-[#E0F2FE] px-2.5 py-1 rounded tabular-nums">
                {dailyDoneCount} / {dailyPlanTasks.length} done
              </span>
            </header>

            {dailyPlanTasks.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#F5F3F6] text-sm text-[#44474E] flex items-center justify-between gap-3">
                <span>No roadmap tasks yet. Discover a career path and generate your roadmap.</span>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="px-3 py-1.5 rounded-lg bg-[#0369A1] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  Discover Careers
                </button>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-[#EFEDF1]">
                {dailyPlanTasks.map((task) => {
                  const done = task.status === 'completed';
                  return (
                    <label
                      key={task.id}
                      className="flex items-start gap-3 py-3 cursor-pointer hover:bg-[#FAF9FC] rounded px-2 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        disabled={togglingTaskId === task.id}
                        onChange={() => handleTaskCheckboxToggle(task)}
                        className="mt-1 rounded border-[#C4C6CF] text-[#0369A1] focus:ring-[#0369A1]"
                      />
                      <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                        <span
                          className={`text-sm text-[#1B1B1E] ${
                            done ? 'line-through opacity-60' : 'font-medium'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="text-xs text-[#44474E]">
                          {task.phaseTitle} · {task.estimatedMinutes} mins
                          {task.resourceTitle ? ` · ${task.resourceTitle}` : ''}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </article>

          {/* Skill Readiness Snapshot */}
          <article className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-[#1B1B1E]">Skill readiness snapshot</h2>
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                className="text-xs font-medium text-[#0369A1] hover:underline cursor-pointer"
              >
                Open Skill Gap Analyzer
              </button>
            </header>

            {skills.length === 0 ? (
              <p className="text-sm text-[#44474E]">
                No skills tracked yet. Open Skill Gap Analyzer to map your current knowledge against your target career.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {skills.slice(0, 4).map((sk) => {
                  const p = skillPercent(sk.status);
                  return (
                    <div key={sk.id} className="flex flex-col gap-1.5 p-3 rounded-lg bg-[#F5F3F6]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#1B1B1E] truncate">
                          {sk.skillName}
                        </span>
                        <span className="font-mono text-xs text-[#44474E] capitalize shrink-0">
                          {sk.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#E9E7EB] rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${skillColor(sk.status)}`} style={{ width: `${p}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        </div>

        {/* Right 5 cols */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Next Recommended Action Indigo Card */}
          <article className="bg-[#4338CA] text-white rounded-xl p-6 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E0E7FF]" aria-hidden="true" />
                <span className="text-xs font-medium text-[#E0E7FF]">Next recommended action</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-[#E0E7FF] text-[#312E81] font-mono text-[11px] font-medium">
                AI Mentor
              </span>
            </header>

            <div className="flex flex-col gap-1.5">
              <h2 className="text-lg font-semibold text-white">
                {activeTask ? activeTask.title : 'Complete your career onboarding'}
              </h2>
              <p className="text-xs leading-relaxed text-[#E0E7FF]">
                {activeTask
                  ? `${activeTask.description} (${activeTask.estimatedMinutes} mins estimated)`
                  : 'Tell Career Guide your current education stage and interests to unlock a personalized roadmap.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate(activeTask ? 'roadmap' : 'onboarding')}
                className="px-4 py-2 rounded-lg bg-white text-[#4338CA] text-sm font-medium hover:bg-[#E0E7FF] cursor-pointer transition-colors"
              >
                {activeTask ? 'Open Roadmap Task' : 'Start Onboarding'}
              </button>
              <button
                type="button"
                disabled={adjusting}
                onClick={handleQuickAdjust30}
                className="px-3 py-2 rounded-lg text-white hover:bg-[#312E81] text-xs font-medium cursor-pointer transition-colors"
              >
                {adjusting ? 'Adjusting...' : 'Adjust to 30 mins/day'}
              </button>
            </div>
          </article>

          {/* Weekly Progress Bar Chart */}
          <article className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#1B1B1E]">Weekly study activity</h2>
                <p className="text-xs text-[#44474E] tabular-nums">
                  {totalWeeklyMinutes} mins logged across recent sessions
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded bg-[#D1FAE5] text-[#064E3B] text-xs font-medium">
                {totalWeeklyMinutes >= 150 ? 'On Track' : 'Building Habit'}
              </span>
            </header>

            <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4">
              {chartDays.map((day, idx) => {
                const log = recentLogs[idx];
                const mins = log?.minutes ?? 0;
                const heightPct = mins > 0 ? Math.max(15, Math.round((mins / maxMinutes) * 100)) : 10;
                return (
                  <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className={`w-full max-w-[28px] rounded-t-sm ${
                        mins > 0 ? (idx === 5 ? 'bg-[#4338CA]' : 'bg-[#0369A1]') : 'bg-[#E9E7EB]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={log ? `${log.logDate}: ${mins} mins` : 'No study logged'}
                    />
                    <span className="font-mono text-xs text-[#44474E]">{day}</span>
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      </section>

      {/* Bottom 2-Col Split: Hackathons & Internships */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <article className="h-full bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#1B1B1E]">Upcoming hackathons</h2>
              <p className="text-xs text-[#44474E]">Sample curated listings — verify dates on official site</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('hackathons')}
              className="text-xs font-medium text-[#0369A1] hover:underline cursor-pointer"
            >
              Browse all
            </button>
          </header>

          <div className="flex flex-col gap-3">
            {displayHackathons.map((h) => {
              const safeUrl = safeExternalHref(h.officialUrl);
              return (
                <div
                  key={h.id}
                  className="p-4 rounded-lg border border-[#E0E2EB] flex items-start justify-between gap-3 hover:bg-[#FAF9FC]"
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#1B1B1E]">{h.name}</h3>
                    <p className="text-xs text-[#44474E] mt-0.5">
                      {h.organizer} · {h.format} · Deadline {h.registrationDeadline}
                    </p>
                  </div>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-[#0369A1] hover:underline"
                    >
                      <span>Official</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </article>

        <article className="h-full bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#1B1B1E]">Tracked &amp; matched internships</h2>
              <p className="text-xs text-[#44474E]">Demo sample records with official career page links</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('internships')}
              className="text-xs font-medium text-[#0369A1] hover:underline cursor-pointer"
            >
              Discover more
            </button>
          </header>

          <div className="flex flex-col gap-3">
            {displayOpps.map((o) => (
              <div
                key={o.id}
                className="p-4 rounded-lg border border-[#E0E2EB] flex items-start justify-between gap-3 hover:bg-[#FAF9FC]"
              >
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#1B1B1E]">{o.roleTitle}</h3>
                  <p className="text-xs text-[#44474E] mt-0.5">
                    {o.company} · {o.location} · Verified {o.lastVerified}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-medium px-2 py-0.5 rounded bg-[#D1FAE5] text-[#064E3B]">
                  {o.applicationStatus || (o.isThirdParty ? '3rd-Party' : 'Official')}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Quick AI Mentor Modal */}
      {mentorModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-mentor-title"
        >
          <div className="bg-white border border-[#C4C6CF] rounded-xl w-full max-w-lg p-6 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#0369A1]" aria-hidden="true" />
                <h2 id="quick-mentor-title" className="text-lg font-semibold text-[#1B1B1E]">
                  AI Career Mentor
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMentorModalOpen(false)}
                aria-label="Close AI Mentor"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#44474E] hover:bg-[#F5F3F6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <div className="p-3 rounded-lg bg-[#F5F3F6] text-xs text-[#44474E]">
              Context loaded: <strong className="text-[#1B1B1E]">{roadmap?.careerGoal || profile?.longTermGoal || 'Exploring'}</strong> ·{' '}
              {profile?.dailyStudyMinutes || 30} mins/day · {completedTasks.length}/{totalTasks} tasks complete
            </div>

            {mentorError && (
              <div role="alert" className="p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-xs">
                {mentorError}
              </div>
            )}

            <div className="p-4 rounded-lg border border-[#E0E2EB] text-sm text-[#1B1B1E] whitespace-pre-wrap max-h-60 overflow-y-auto">
              {mentorReply}
            </div>

            <form onSubmit={handleQuickMentorSubmit} className="flex items-center gap-2">
              <input
                type="text"
                aria-label="Ask AI Career Mentor"
                value={mentorInput}
                onChange={(e) => setMentorInput(e.target.value)}
                placeholder="e.g. What should I study next?"
                className="flex-1 px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-sm"
              />
              <button
                type="submit"
                disabled={mentorLoading}
                className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-sm font-medium hover:bg-[#1E3A63] cursor-pointer disabled:opacity-60"
              >
                {mentorLoading ? 'Thinking...' : 'Send'}
              </button>
            </form>
            <button
              type="button"
              onClick={() => {
                setMentorModalOpen(false);
                onNavigate('mentor');
              }}
              className="text-xs font-medium text-[#0369A1] hover:underline self-start cursor-pointer"
            >
              Open full mentor workspace &amp; conversation history →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
