import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Sparkles, CheckCircle2, Info, ArrowRight, ArrowLeft } from 'lucide-react';
import type { PageId, StudentProfile, User } from '../types';
import { apiRequest } from '../lib/api';

interface OnboardingProps {
  userId: number;
  initialProfile: StudentProfile | null;
  onProfileSaved: (profile: StudentProfile) => void;
  onNavigate: (page: PageId) => void;
}

interface OnboardingDraft {
  step: number;
  educationLevel: string;
  boardOrUniversity: string;
  streamOrMajor: string;
  currentYear: string;
  enjoyedSubjects: string;
  challengingSubjects: string;
  preferredLocation: string;
  willingToRelocate: boolean;
  interestsRaw: string;
  careerCuriosityRaw: string;
  workStyle: string;
  preferredLanguagesRaw: string;
  knownSkillsRaw: string;
  toolsUsedRaw: string;
  completedProjectsText: string;
  completedCertsText: string;
  experienceText: string;
  shortTermGoal: string;
  longTermGoal: string;
  dailyStudyMinutes: number;
  monthlyBudgetInr: number;
  studyMode: 'online' | 'offline' | 'hybrid';
  eventLocationPref: string;
}

function draftKey(userId: number): string {
  return `cg_onboarding_draft_${userId}`;
}

function readDraft(userId: number): Partial<OnboardingDraft> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(draftKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function OnboardingWizard({
  userId,
  initialProfile,
  onProfileSaved,
  onNavigate,
}: OnboardingProps) {
  const initialDraft = useRef(readDraft(userId));
  const d = initialDraft.current;

  const [step, setStep] = useState<number>(
    d?.step && d.step >= 1 && d.step <= 5 ? d.step : 1
  );
  const [saving, setSaving] = useState(false);
  const [interpreting, setInterpreting] = useState(false);
  const [error, setError] = useState('');

  const [educationLevel, setEducationLevel] = useState(
    d?.educationLevel ?? initialProfile?.educationLevel ?? 'Class 10'
  );
  const [boardOrUniversity, setBoardOrUniversity] = useState(
    d?.boardOrUniversity ?? initialProfile?.boardOrUniversity ?? ''
  );
  const [streamOrMajor, setStreamOrMajor] = useState(
    d?.streamOrMajor ?? initialProfile?.streamOrMajor ?? ''
  );
  const [currentYear, setCurrentYear] = useState(
    d?.currentYear ?? initialProfile?.currentYear ?? ''
  );
  const [enjoyedSubjects, setEnjoyedSubjects] = useState(
    d?.enjoyedSubjects ?? initialProfile?.enjoyedSubjects ?? ''
  );
  const [challengingSubjects, setChallengingSubjects] = useState(
    d?.challengingSubjects ?? initialProfile?.challengingSubjects ?? ''
  );
  const [preferredLocation, setPreferredLocation] = useState(
    d?.preferredLocation ?? initialProfile?.preferredLocation ?? ''
  );
  const [willingToRelocate, setWillingToRelocate] = useState(
    d?.willingToRelocate ?? initialProfile?.willingToRelocate ?? true
  );

  const [interestsRaw, setInterestsRaw] = useState(
    d?.interestsRaw ?? (initialProfile?.interests || []).join(', ')
  );
  const [careerCuriosityRaw, setCareerCuriosityRaw] = useState(
    d?.careerCuriosityRaw ?? (initialProfile?.careerCuriosity || []).join(', ')
  );
  const [workStyle, setWorkStyle] = useState(
    d?.workStyle ?? initialProfile?.workStyle ?? 'Practical & hands-on'
  );
  const [preferredLanguagesRaw, setPreferredLanguagesRaw] = useState(
    d?.preferredLanguagesRaw ??
      (initialProfile?.preferredLanguages?.length
        ? initialProfile.preferredLanguages
        : ['English']
      ).join(', ')
  );

  const [knownSkillsRaw, setKnownSkillsRaw] = useState(
    d?.knownSkillsRaw ?? (initialProfile?.knownSkills || []).join(', ')
  );
  const [toolsUsedRaw, setToolsUsedRaw] = useState(
    d?.toolsUsedRaw ?? (initialProfile?.toolsUsed || []).join(', ')
  );
  const [completedProjectsText, setCompletedProjectsText] = useState(
    d?.completedProjectsText ?? initialProfile?.completedProjectsText ?? ''
  );
  const [completedCertsText, setCompletedCertsText] = useState(
    d?.completedCertsText ?? initialProfile?.completedCertsText ?? ''
  );
  const [experienceText, setExperienceText] = useState(
    d?.experienceText ?? initialProfile?.experienceText ?? ''
  );

  const [shortTermGoal, setShortTermGoal] = useState(
    d?.shortTermGoal ?? initialProfile?.shortTermGoal ?? ''
  );
  const [longTermGoal, setLongTermGoal] = useState(
    d?.longTermGoal ?? initialProfile?.longTermGoal ?? ''
  );
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState<number>(
    d?.dailyStudyMinutes ?? initialProfile?.dailyStudyMinutes ?? 45
  );
  const [monthlyBudgetInr, setMonthlyBudgetInr] = useState<number>(
    d?.monthlyBudgetInr ?? initialProfile?.monthlyBudgetInr ?? 0
  );
  const [studyMode, setStudyMode] = useState<'online' | 'offline' | 'hybrid'>(
    d?.studyMode ?? initialProfile?.studyMode ?? 'online'
  );
  const [eventLocationPref, setEventLocationPref] = useState(
    d?.eventLocationPref ?? initialProfile?.eventLocationPref ?? ''
  );

  // Sync from server profile when it loads asynchronously, unless user has an active local draft
  const syncedServerRef = useRef(Boolean(d));
  useEffect(() => {
    if (!initialProfile || syncedServerRef.current) return;
    syncedServerRef.current = true;
    setEducationLevel(initialProfile.educationLevel || 'Class 10');
    setBoardOrUniversity(initialProfile.boardOrUniversity || '');
    setStreamOrMajor(initialProfile.streamOrMajor || '');
    setCurrentYear(initialProfile.currentYear || '');
    setEnjoyedSubjects(initialProfile.enjoyedSubjects || '');
    setChallengingSubjects(initialProfile.challengingSubjects || '');
    setPreferredLocation(initialProfile.preferredLocation || '');
    setWillingToRelocate(initialProfile.willingToRelocate ?? true);
    setInterestsRaw((initialProfile.interests || []).join(', '));
    setCareerCuriosityRaw((initialProfile.careerCuriosity || []).join(', '));
    setWorkStyle(initialProfile.workStyle || 'Practical & hands-on');
    setPreferredLanguagesRaw(
      (initialProfile.preferredLanguages?.length
        ? initialProfile.preferredLanguages
        : ['English']
      ).join(', ')
    );
    setKnownSkillsRaw((initialProfile.knownSkills || []).join(', '));
    setToolsUsedRaw((initialProfile.toolsUsed || []).join(', '));
    setCompletedProjectsText(initialProfile.completedProjectsText || '');
    setCompletedCertsText(initialProfile.completedCertsText || '');
    setExperienceText(initialProfile.experienceText || '');
    setShortTermGoal(initialProfile.shortTermGoal || '');
    setLongTermGoal(initialProfile.longTermGoal || '');
    setDailyStudyMinutes(initialProfile.dailyStudyMinutes || 45);
    setMonthlyBudgetInr(initialProfile.monthlyBudgetInr || 0);
    setStudyMode(initialProfile.studyMode || 'online');
    setEventLocationPref(initialProfile.eventLocationPref || '');
  }, [initialProfile]);

  // Persist non-sensitive onboarding draft across browser refreshes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const snapshot: OnboardingDraft = {
      step,
      educationLevel,
      boardOrUniversity,
      streamOrMajor,
      currentYear,
      enjoyedSubjects,
      challengingSubjects,
      preferredLocation,
      willingToRelocate,
      interestsRaw,
      careerCuriosityRaw,
      workStyle,
      preferredLanguagesRaw,
      knownSkillsRaw,
      toolsUsedRaw,
      completedProjectsText,
      completedCertsText,
      experienceText,
      shortTermGoal,
      longTermGoal,
      dailyStudyMinutes,
      monthlyBudgetInr,
      studyMode,
      eventLocationPref,
    };
    try {
      window.sessionStorage.setItem(draftKey(userId), JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    userId,
    step,
    educationLevel,
    boardOrUniversity,
    streamOrMajor,
    currentYear,
    enjoyedSubjects,
    challengingSubjects,
    preferredLocation,
    willingToRelocate,
    interestsRaw,
    careerCuriosityRaw,
    workStyle,
    preferredLanguagesRaw,
    knownSkillsRaw,
    toolsUsedRaw,
    completedProjectsText,
    completedCertsText,
    experienceText,
    shortTermGoal,
    longTermGoal,
    dailyStudyMinutes,
    monthlyBudgetInr,
    studyMode,
    eventLocationPref,
  ]);

  function parseList(raw: string): string[] {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function validateStep(stepNum: number): string | null {
    if (stepNum === 1) {
      if (!educationLevel.trim()) return 'Please select your current education level.';
      if (preferredLocation.trim().length > 100) {
        return 'Preferred location should be 100 characters or fewer.';
      }
      return null;
    }
    if (stepNum === 2) {
      const hasInterests = parseList(interestsRaw).length > 0;
      const hasCuriosity = parseList(careerCuriosityRaw).length > 0;
      if (!hasInterests && !hasCuriosity) {
        return 'Please enter at least one topic you enjoy or a career area you are curious about.';
      }
      if (parseList(preferredLanguagesRaw).length === 0) {
        return 'Please enter at least one preferred learning language (e.g. English).';
      }
      return null;
    }
    if (stepNum === 3) {
      if (completedProjectsText.length > 1000 || experienceText.length > 1000) {
        return 'Project and experience descriptions must be under 1000 characters.';
      }
      return null;
    }
    if (stepNum === 4) {
      if (!shortTermGoal.trim() && !longTermGoal.trim()) {
        return 'Please enter either a short-term goal or a career direction you want to explore.';
      }
      return null;
    }
    if (stepNum === 5) {
      if (!Number.isFinite(dailyStudyMinutes) || dailyStudyMinutes < 15 || dailyStudyMinutes > 480) {
        return 'Daily study time must be between 15 and 480 minutes.';
      }
      if (!Number.isFinite(monthlyBudgetInr) || monthlyBudgetInr < 0 || monthlyBudgetInr > 500000) {
        return 'Monthly budget must be 0 or a realistic positive INR amount.';
      }
      return null;
    }
    return null;
  }

  function buildPayload(completeOnboarding: boolean) {
    return {
      educationLevel,
      boardOrUniversity,
      streamOrMajor,
      currentYear,
      enjoyedSubjects,
      challengingSubjects,
      preferredLocation,
      willingToRelocate,
      interests: parseList(interestsRaw),
      careerCuriosity: parseList(careerCuriosityRaw),
      workStyle,
      preferredLanguages: parseList(preferredLanguagesRaw),
      knownSkills: parseList(knownSkillsRaw),
      toolsUsed: parseList(toolsUsedRaw),
      completedProjectsText,
      completedCertsText,
      experienceText,
      shortTermGoal,
      longTermGoal,
      dailyStudyMinutes: Number.isFinite(dailyStudyMinutes) ? Math.min(480, Math.max(15, dailyStudyMinutes)) : 45,
      monthlyBudgetInr: Number.isFinite(monthlyBudgetInr) ? Math.max(0, monthlyBudgetInr) : 0,
      studyMode,
      eventLocationPref,
      onboardingCompleted: completeOnboarding,
    };
  }

  function handleStepJump(targetStep: number) {
    setError('');
    if (targetStep <= step) {
      setStep(targetStep);
      return;
    }
    for (let s = step; s < targetStep; s += 1) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
    }
    setStep(targetStep);
  }

  async function handleNextStep() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    const nextStep = Math.min(5, step + 1);
    setStep(nextStep);
    // Persist partial progress to server in the background so it survives devices/re-login too
    try {
      const res = await apiRequest<{ profile: StudentProfile }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(buildPayload(Boolean(initialProfile?.onboardingCompleted))),
      });
      onProfileSaved(res.profile);
    } catch {
      // Local session draft still preserves step progress
    }
  }

  async function saveProfile(completeOnboarding: boolean, runAiInterpretation: boolean) {
    if (runAiInterpretation) {
      for (let s = 1; s <= 5; s += 1) {
        const err = validateStep(s);
        if (err) {
          setStep(s);
          setError(err);
          return;
        }
      }
    }
    setSaving(true);
    setError('');
    try {
      const res = await apiRequest<{ profile: StudentProfile }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(buildPayload(completeOnboarding)),
      });
      let finalProfile = res.profile;
      if (runAiInterpretation) {
        setInterpreting(true);
        try {
          const aiRes = await apiRequest<{ profile: StudentProfile }>('/api/profile/interpret', {
            method: 'POST',
          });
          finalProfile = aiRes.profile;
        } catch (aiErr) {
          setError(
            aiErr instanceof Error
              ? `Profile saved, but AI summary could not run: ${aiErr.message}`
              : 'Profile saved.'
          );
        } finally {
          setInterpreting(false);
        }
      }
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.removeItem(draftKey(userId));
        } catch {
          // ignore
        }
      }
      onProfileSaved(finalProfile);
      if (!runAiInterpretation || finalProfile.profileSummary) {
        onNavigate('profile');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  }

  const stepLabels = [
    '1. Education',
    '2. Interests',
    '3. Skills',
    '4. Career Goals',
    '5. Time & Budget',
  ];

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C4C6CF]">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1B1E]">Student Onboarding Assessment</h1>
          <p className="text-sm text-[#44474E]">
            Step {step} of 5 · Share what helps Career Guide personalize your roadmap. Drafts save automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => saveProfile(true, false)}
          disabled={saving}
          className="text-sm font-medium text-[#0369A1] hover:underline whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Skip remaining & finish later'}
        </button>
      </header>

      {/* Progress steps */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {stepLabels.map((label, idx) => {
          const active = step === idx + 1;
          const done = step > idx + 1;
          return (
            <button
              key={label}
              type="button"
              onClick={() => handleStepJump(idx + 1)}
              className={`py-2 px-3 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F294A] text-white'
                  : done
                    ? 'bg-[#D1FAE5] text-[#064E3B]'
                    : 'bg-white border border-[#E0E2EB] text-[#44474E]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FEF3C7] text-[#78350F] text-sm">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-5">
        {step === 1 && (
          <>
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] text-xs">
              <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Why we ask: Your education level and board help filter realistic streams, degrees, and beginner internships you are actually eligible for.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-edu-level" className="text-sm font-medium text-[#1B1B1E]">
                  Current Education Level *
                </label>
                <select
                  id="ob-edu-level"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm bg-white"
                >
                  <option value="Class 10">Class 10</option>
                  <option value="Class 11">Class 11</option>
                  <option value="Class 12">Class 12</option>
                  <option value="Diploma">Diploma / Polytechnic</option>
                  <option value="Undergraduate">Undergraduate (B.Tech / B.Sc / B.Com / BA / BCA)</option>
                  <option value="Other">Other / Self-Learner</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-board" className="text-sm font-medium text-[#1B1B1E]">
                  Board or University (optional)
                </label>
                <input
                  id="ob-board"
                  type="text"
                  value={boardOrUniversity}
                  onChange={(e) => setBoardOrUniversity(e.target.value)}
                  placeholder="e.g. CBSE, ICSE, State Board, SPPU"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-stream" className="text-sm font-medium text-[#1B1B1E]">
                  Stream or Major (if chosen)
                </label>
                <input
                  id="ob-stream"
                  type="text"
                  value={streamOrMajor}
                  onChange={(e) => setStreamOrMajor(e.target.value)}
                  placeholder="e.g. Science PCM, Commerce, B.Tech CSE"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-year" className="text-sm font-medium text-[#1B1B1E]">
                  Current Year or Semester
                </label>
                <input
                  id="ob-year"
                  type="text"
                  value={currentYear}
                  onChange={(e) => setCurrentYear(e.target.value)}
                  placeholder="e.g. 2nd Year · Sem 3"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-enjoyed" className="text-sm font-medium text-[#1B1B1E]">
                  Subjects You Enjoy
                </label>
                <input
                  id="ob-enjoyed"
                  type="text"
                  value={enjoyedSubjects}
                  onChange={(e) => setEnjoyedSubjects(e.target.value)}
                  placeholder="e.g. Mathematics, Computer Science, Economics"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-challenging" className="text-sm font-medium text-[#1B1B1E]">
                  Subjects You Find Challenging
                </label>
                <input
                  id="ob-challenging"
                  type="text"
                  value={challengingSubjects}
                  onChange={(e) => setChallengingSubjects(e.target.value)}
                  placeholder="e.g. Physics, Memorizing theory"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-location" className="text-sm font-medium text-[#1B1B1E]">
                  Preferred Study / Work City (optional)
                </label>
                <input
                  id="ob-location"
                  type="text"
                  value={preferredLocation}
                  onChange={(e) => setPreferredLocation(e.target.value)}
                  placeholder="e.g. Pune, Bengaluru, Remote"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm text-[#1B1B1E] sm:pt-6 cursor-pointer">
                <input
                  type="checkbox"
                  checked={willingToRelocate}
                  onChange={(e) => setWillingToRelocate(e.target.checked)}
                  className="rounded border-[#C4C6CF] text-[#0369A1]"
                />
                <span>Open to relocating for college or internships</span>
              </label>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ob-interests" className="text-sm font-medium text-[#1B1B1E]">
                Topics &amp; Activities You Enjoy (comma-separated) *
              </label>
              <input
                id="ob-interests"
                type="text"
                value={interestsRaw}
                onChange={(e) => setInterestsRaw(e.target.value)}
                placeholder="e.g. Building practical tools, Puzzles, Teaching peers, Design"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ob-curiosity" className="text-sm font-medium text-[#1B1B1E]">
                Career Areas You Are Curious About
              </label>
              <input
                id="ob-curiosity"
                type="text"
                value={careerCuriosityRaw}
                onChange={(e) => setCareerCuriosityRaw(e.target.value)}
                placeholder="e.g. Java Software Developer, Data Analyst, UI/UX Designer, Commerce & Finance"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-workstyle" className="text-sm font-medium text-[#1B1B1E]">
                  Preferred Work Style
                </label>
                <select
                  id="ob-workstyle"
                  value={workStyle}
                  onChange={(e) => setWorkStyle(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm bg-white"
                >
                  <option value="Practical & hands-on">Practical &amp; hands-on</option>
                  <option value="Analytical & problem-solving">Analytical &amp; problem-solving</option>
                  <option value="Creative & visual">Creative &amp; visual</option>
                  <option value="People-focused & communication">People-focused &amp; communication</option>
                  <option value="Research-oriented & deep study">Research-oriented &amp; deep study</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-languages" className="text-sm font-medium text-[#1B1B1E]">
                  Preferred Learning Languages *
                </label>
                <input
                  id="ob-languages"
                  type="text"
                  value={preferredLanguagesRaw}
                  onChange={(e) => setPreferredLanguagesRaw(e.target.value)}
                  placeholder="e.g. English, Hindi, Marathi"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ob-skills" className="text-sm font-medium text-[#1B1B1E]">
                Skills You Already Know (comma-separated, optional)
              </label>
              <input
                id="ob-skills"
                type="text"
                value={knownSkillsRaw}
                onChange={(e) => setKnownSkillsRaw(e.target.value)}
                placeholder="e.g. Java Basics, SQL Basics, Beginner Python, Excel"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ob-tools" className="text-sm font-medium text-[#1B1B1E]">
                Tools or Software Used (optional)
              </label>
              <input
                id="ob-tools"
                type="text"
                value={toolsUsedRaw}
                onChange={(e) => setToolsUsedRaw(e.target.value)}
                placeholder="e.g. VS Code, IntelliJ, GitHub, Canva, Tally"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ob-projects" className="text-sm font-medium text-[#1B1B1E]">
                Projects Completed (optional)
              </label>
              <textarea
                id="ob-projects"
                rows={2}
                value={completedProjectsText}
                onChange={(e) => setCompletedProjectsText(e.target.value)}
                placeholder="Describe any school/college or personal projects you have tried"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-certs" className="text-sm font-medium text-[#1B1B1E]">
                  Courses / Certifications Completed
                </label>
                <input
                  id="ob-certs"
                  type="text"
                  value={completedCertsText}
                  onChange={(e) => setCompletedCertsText(e.target.value)}
                  placeholder="e.g. SQLBolt, NPTEL Python"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-exp" className="text-sm font-medium text-[#1B1B1E]">
                  Clubs, Competitions or Volunteering
                </label>
                <input
                  id="ob-exp"
                  type="text"
                  value={experienceText}
                  onChange={(e) => setExperienceText(e.target.value)}
                  placeholder="e.g. Coding club member, science fair"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] text-xs">
              <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Share at least a 3-month objective or a long-term direction so Career Guide can suggest realistic pathways and entry milestones.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-short-goal" className="text-sm font-medium text-[#1B1B1E]">
                  Short-Term Goal (next 3 months) *
                </label>
                <input
                  id="ob-short-goal"
                  type="text"
                  value={shortTermGoal}
                  onChange={(e) => setShortTermGoal(e.target.value)}
                  placeholder="e.g. Pick my Class 11 stream or build a JDBC project"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-long-goal" className="text-sm font-medium text-[#1B1B1E]">
                  Long-Term Direction (if you have one)
                </label>
                <input
                  id="ob-long-goal"
                  type="text"
                  value={longTermGoal}
                  onChange={(e) => setLongTermGoal(e.target.value)}
                  placeholder="e.g. Java Software Developer (leave blank if unsure)"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-study-mode" className="text-sm font-medium text-[#1B1B1E]">
                  Preferred Mode for Events &amp; Internships
                </label>
                <select
                  id="ob-study-mode"
                  value={studyMode}
                  onChange={(e) => setStudyMode(e.target.value as 'online' | 'offline' | 'hybrid')}
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm bg-white"
                >
                  <option value="online">Online / Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="offline">In-Person / Offline</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-event-loc" className="text-sm font-medium text-[#1B1B1E]">
                  Location Preference for Events
                </label>
                <input
                  id="ob-event-loc"
                  type="text"
                  value={eventLocationPref}
                  onChange={(e) => setEventLocationPref(e.target.value)}
                  placeholder="e.g. Pune or Online"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] text-xs">
              <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Why we ask about budget &amp; time: Career Guide prioritizes free courses when budget is INR 0 and sizes daily roadmap tasks to fit your real schedule (15–480 mins/day).
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-minutes" className="text-sm font-medium text-[#1B1B1E]">
                  Daily Study Time Available (minutes/day) *
                </label>
                <input
                  id="ob-minutes"
                  type="number"
                  min={15}
                  max={480}
                  value={dailyStudyMinutes}
                  onChange={(e) => setDailyStudyMinutes(Number(e.target.value))}
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm font-mono tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-budget" className="text-sm font-medium text-[#1B1B1E]">
                  Monthly Learning Budget (INR) *
                </label>
                <input
                  id="ob-budget"
                  type="number"
                  min={0}
                  value={monthlyBudgetInr}
                  onChange={(e) => setMonthlyBudgetInr(Number(e.target.value))}
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#F5F3F6] text-xs text-[#44474E] space-y-1">
              <div className="font-semibold text-[#1B1B1E]">Ready to save &amp; personalize</div>
              <p>
                Stage: <strong>{educationLevel}</strong>
                {streamOrMajor ? ` · ${streamOrMajor}` : ''} · Pace:{' '}
                <strong>{dailyStudyMinutes} mins/day</strong> ·{' '}
                {monthlyBudgetInr === 0 ? 'Free courses prioritized' : `Budget INR ${monthlyBudgetInr}/mo`}
              </p>
            </div>
          </>
        )}

        {/* Wizard Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-[#E0E2EB]">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError('');
              setStep((s) => Math.max(1, s - 1));
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#C4C6CF] text-sm font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#1E3A63] text-white text-sm font-medium cursor-pointer"
            >
              <span>Next Step</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving || interpreting}
              onClick={() => saveProfile(true, true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0369A1] hover:bg-[#0C4A6E] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>
                {interpreting
                  ? 'Generating Profile Summary...'
                  : saving
                    ? 'Saving Profile...'
                    : 'Save & Interpret Profile'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface ProfilePageProps {
  user: User;
  profile: StudentProfile | null;
  onProfileUpdated: (profile: StudentProfile) => void;
  onNavigate: (page: PageId) => void;
}

export function StudentProfilePage({
  user,
  profile,
  onProfileUpdated,
  onNavigate,
}: ProfilePageProps) {
  const [interpreting, setInterpreting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [savingQuick, setSavingQuick] = useState(false);
  const [dailyMinutes, setDailyMinutes] = useState(profile?.dailyStudyMinutes || 30);
  const [monthlyBudgetInr, setMonthlyBudgetInr] = useState(profile?.monthlyBudgetInr ?? 0);
  const [longTermGoal, setLongTermGoal] = useState(profile?.longTermGoal || '');
  const [knownSkillsRaw, setKnownSkillsRaw] = useState((profile?.knownSkills || []).join(', '));
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile) return;
    setDailyMinutes(profile.dailyStudyMinutes || 30);
    setMonthlyBudgetInr(profile.monthlyBudgetInr ?? 0);
    setLongTermGoal(profile.longTermGoal || '');
    setKnownSkillsRaw((profile.knownSkills || []).join(', '));
  }, [profile]);

  const initials =
    user.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase())
      .join('') || 'ST';

  if (!profile) {
    return (
      <div className="p-8 bg-white border border-[#C4C6CF] rounded-xl text-center">
        <p className="text-sm text-[#44474E]">No profile saved yet.</p>
        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="mt-3 px-4 py-2 rounded-lg bg-[#0369A1] text-white text-sm font-medium cursor-pointer"
        >
          Start Onboarding
        </button>
      </div>
    );
  }

  async function handleReinterpret() {
    setInterpreting(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await apiRequest<{ profile: StudentProfile }>('/api/profile/interpret', {
        method: 'POST',
      });
      onProfileUpdated(res.profile);
      setStatusMsg('AI profile summary refreshed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to interpret profile.');
    } finally {
      setInterpreting(false);
    }
  }

  async function handleQuickSave(e: FormEvent) {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    if (!Number.isFinite(dailyMinutes) || dailyMinutes < 15 || dailyMinutes > 480) {
      setError('Daily study minutes must be between 15 and 480.');
      return;
    }
    if (!Number.isFinite(monthlyBudgetInr) || monthlyBudgetInr < 0 || monthlyBudgetInr > 500000) {
      setError('Monthly budget must be 0 or a valid positive amount.');
      return;
    }
    if (longTermGoal.trim().length > 160) {
      setError('Target career goal must be 160 characters or fewer.');
      return;
    }

    setSavingQuick(true);
    try {
      const res = await apiRequest<{ profile: StudentProfile }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profile,
          dailyStudyMinutes: dailyMinutes,
          monthlyBudgetInr,
          longTermGoal: longTermGoal.trim(),
          knownSkills: knownSkillsRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      onProfileUpdated(res.profile);
      setEditing(false);
      setStatusMsg('Profile changes saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSavingQuick(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C4C6CF]">
        <div className="flex items-center gap-3.5">
          <div
            aria-label={`${user.fullName} profile badge`}
            className="w-12 h-12 rounded-full bg-[#0F294A] text-white flex items-center justify-center font-headline text-sm font-bold shrink-0"
          >
            {initials}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1B1B1E]">{user.fullName}</h1>
            <p className="text-sm text-[#44474E]">
              {user.email} · Context used to tailor your roadmap and mentor advice.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="px-4 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] cursor-pointer"
          >
            Edit Full Onboarding
          </button>
          <button
            type="button"
            onClick={handleReinterpret}
            disabled={interpreting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0369A1] text-white text-sm font-medium hover:bg-[#0C4A6E] cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{interpreting ? 'Refreshing...' : 'Refresh AI Summary'}</span>
          </button>
        </div>
      </header>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-[#D1FAE5] text-[#064E3B] text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      {/* AI Generated Profile Interpretation */}
      <section className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#0F294A]">Profile Summary</h2>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="text-sm font-medium text-[#0369A1] hover:underline cursor-pointer"
          >
            Discover Matching Careers →
          </button>
        </div>
        <p className="text-sm leading-relaxed text-[#1B1B1E]">
          {profile.profileSummary ||
            'Complete onboarding or click "Refresh AI Summary" to generate a concise overview of your current stage, strengths, and constraints.'}
        </p>

        {profile.unknowns.length > 0 && (
          <div className="pt-3 border-t border-[#E0E2EB]">
            <h3 className="text-xs font-semibold text-[#44474E] mb-2">Important unknowns &amp; items to verify</h3>
            <ul className="list-disc pl-5 flex flex-col gap-1 text-sm text-[#44474E]">
              {profile.unknowns.map((u, idx) => (
                <li key={idx}>{u}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Structured Profile Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-3">
          <h2 className="text-base font-semibold text-[#0F294A]">Education Stage</h2>
          <dl className="grid grid-cols-2 gap-y-2.5 text-sm">
            <dt className="text-[#44474E]">Level</dt>
            <dd className="font-medium text-[#1B1B1E]">{profile.educationLevel || 'Not set'}</dd>
            <dt className="text-[#44474E]">Board / University</dt>
            <dd className="font-medium text-[#1B1B1E]">{profile.boardOrUniversity || 'Not set'}</dd>
            <dt className="text-[#44474E]">Stream / Major</dt>
            <dd className="font-medium text-[#1B1B1E]">{profile.streamOrMajor || 'Not set'}</dd>
            <dt className="text-[#44474E]">Year / Semester</dt>
            <dd className="font-medium text-[#1B1B1E]">{profile.currentYear || 'Not set'}</dd>
            <dt className="text-[#44474E]">Enjoyed Subjects</dt>
            <dd className="font-medium text-[#1B1B1E]">{profile.enjoyedSubjects || 'Not set'}</dd>
            <dt className="text-[#44474E]">Challenging Subjects</dt>
            <dd className="font-medium text-[#1B1B1E]">{profile.challengingSubjects || 'Not set'}</dd>
          </dl>
        </section>

        <section className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0F294A]">Goals, Time &amp; Skills</h2>
            <button
              type="button"
              onClick={() => {
                setError('');
                setEditing((v) => !v);
              }}
              className="text-xs font-medium text-[#0369A1] hover:underline cursor-pointer"
            >
              {editing ? 'Cancel' : 'Quick Edit'}
            </button>
          </div>

          {!editing ? (
            <dl className="grid grid-cols-2 gap-y-2.5 text-sm">
              <dt className="text-[#44474E]">Target Career Goal</dt>
              <dd className="font-medium text-[#1B1B1E]">{profile.longTermGoal || 'Exploring options'}</dd>
              <dt className="text-[#44474E]">Daily Study Time</dt>
              <dd className="font-mono font-medium text-[#1B1B1E] tabular-nums">{profile.dailyStudyMinutes} mins/day</dd>
              <dt className="text-[#44474E]">Monthly Budget</dt>
              <dd className="font-mono font-medium text-[#1B1B1E] tabular-nums">INR {profile.monthlyBudgetInr}</dd>
              <dt className="text-[#44474E]">Preferred Mode</dt>
              <dd className="font-medium text-[#1B1B1E] capitalize">{profile.studyMode}</dd>
              <dt className="text-[#44474E]">Known Skills</dt>
              <dd className="font-medium text-[#1B1B1E]">{profile.knownSkills.join(', ') || 'None added yet'}</dd>
              <dt className="text-[#44474E]">Interests</dt>
              <dd className="font-medium text-[#1B1B1E]">{profile.interests.join(', ') || 'None added yet'}</dd>
            </dl>
          ) : (
            <form onSubmit={handleQuickSave} noValidate className="flex flex-col gap-3">
              <label className="text-xs font-medium text-[#44474E]">
                Target Goal
                <input
                  type="text"
                  maxLength={160}
                  value={longTermGoal}
                  onChange={(e) => setLongTermGoal(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-sm text-[#1B1B1E]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-medium text-[#44474E]">
                  Daily Study Minutes (15–480)
                  <input
                    type="number"
                    min={15}
                    max={480}
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-sm font-mono text-[#1B1B1E]"
                  />
                </label>
                <label className="text-xs font-medium text-[#44474E]">
                  Monthly Budget (INR)
                  <input
                    type="number"
                    min={0}
                    value={monthlyBudgetInr}
                    onChange={(e) => setMonthlyBudgetInr(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-sm font-mono text-[#1B1B1E]"
                  />
                </label>
              </div>
              <label className="text-xs font-medium text-[#44474E]">
                Known Skills (comma-separated)
                <input
                  type="text"
                  value={knownSkillsRaw}
                  onChange={(e) => setKnownSkillsRaw(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-sm text-[#1B1B1E]"
                />
              </label>
              <button
                type="submit"
                disabled={savingQuick}
                className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-sm font-medium self-start cursor-pointer disabled:opacity-60"
              >
                {savingQuick ? 'Saving...' : 'Save Quick Edits'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

