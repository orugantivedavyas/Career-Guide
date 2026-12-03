import { useState, type FormEvent } from 'react';
import { Sparkles, CheckCircle2, Info, ArrowRight, ArrowLeft } from 'lucide-react';
import type { PageId, StudentProfile } from '../types';
import { apiRequest } from '../lib/api';

interface OnboardingProps {
  initialProfile: StudentProfile | null;
  onProfileSaved: (profile: StudentProfile) => void;
  onNavigate: (page: PageId) => void;
}

export function OnboardingWizard({
  initialProfile,
  onProfileSaved,
  onNavigate,
}: OnboardingProps) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [interpreting, setInterpreting] = useState(false);
  const [error, setError] = useState('');

  const [educationLevel, setEducationLevel] = useState(initialProfile?.educationLevel || 'Class 10');
  const [boardOrUniversity, setBoardOrUniversity] = useState(initialProfile?.boardOrUniversity || '');
  const [streamOrMajor, setStreamOrMajor] = useState(initialProfile?.streamOrMajor || '');
  const [currentYear, setCurrentYear] = useState(initialProfile?.currentYear || '');
  const [enjoyedSubjects, setEnjoyedSubjects] = useState(initialProfile?.enjoyedSubjects || '');
  const [challengingSubjects, setChallengingSubjects] = useState(initialProfile?.challengingSubjects || '');
  const [preferredLocation, setPreferredLocation] = useState(initialProfile?.preferredLocation || '');
  const [willingToRelocate, setWillingToRelocate] = useState(initialProfile?.willingToRelocate ?? true);

  const [interestsRaw, setInterestsRaw] = useState((initialProfile?.interests || []).join(', '));
  const [careerCuriosityRaw, setCareerCuriosityRaw] = useState((initialProfile?.careerCuriosity || []).join(', '));
  const [workStyle, setWorkStyle] = useState(initialProfile?.workStyle || 'Practical & problem-solving');
  const [preferredLanguagesRaw, setPreferredLanguagesRaw] = useState(
    (initialProfile?.preferredLanguages?.length ? initialProfile.preferredLanguages : ['English']).join(', ')
  );

  const [knownSkillsRaw, setKnownSkillsRaw] = useState((initialProfile?.knownSkills || []).join(', '));
  const [toolsUsedRaw, setToolsUsedRaw] = useState((initialProfile?.toolsUsed || []).join(', '));
  const [completedProjectsText, setCompletedProjectsText] = useState(initialProfile?.completedProjectsText || '');
  const [completedCertsText, setCompletedCertsText] = useState(initialProfile?.completedCertsText || '');
  const [experienceText, setExperienceText] = useState(initialProfile?.experienceText || '');

  const [shortTermGoal, setShortTermGoal] = useState(initialProfile?.shortTermGoal || '');
  const [longTermGoal, setLongTermGoal] = useState(initialProfile?.longTermGoal || '');
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState(initialProfile?.dailyStudyMinutes || 45);
  const [monthlyBudgetInr, setMonthlyBudgetInr] = useState(initialProfile?.monthlyBudgetInr || 0);
  const [studyMode, setStudyMode] = useState<'online' | 'offline' | 'hybrid'>(initialProfile?.studyMode || 'online');
  const [eventLocationPref, setEventLocationPref] = useState(initialProfile?.eventLocationPref || '');

  function parseList(raw: string): string[] {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  async function saveProfile(completeOnboarding: boolean, runAiInterpretation: boolean) {
    setSaving(true);
    setError('');
    try {
      const payload = {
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
        dailyStudyMinutes,
        monthlyBudgetInr,
        studyMode,
        eventLocationPref,
        onboardingCompleted: completeOnboarding,
      };
      const res = await apiRequest<{ profile: StudentProfile }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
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
          // Profile is still saved even if Gemini key isn't configured yet
          setError(
            aiErr instanceof Error
              ? `Profile saved, but AI summary could not run: ${aiErr.message}`
              : 'Profile saved.'
          );
        } finally {
          setInterpreting(false);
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

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C4C6CF]">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1B1E]">Student Onboarding Assessment</h1>
          <p className="text-sm text-[#44474E]">
            Step {step} of 4 · Share only what helps us personalize your career roadmap. You can skip optional fields anytime.
          </p>
        </div>
        <button
          type="button"
          onClick={() => saveProfile(true, false)}
          disabled={saving}
          className="text-sm font-medium text-[#0369A1] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          Skip remaining &amp; finish later
        </button>
      </header>

      {/* Progress steps */}
      <div className="grid grid-cols-4 gap-2">
        {['1. Education', '2. Interests', '3. Skills', '4. Goals & Time'].map((label, idx) => {
          const active = step === idx + 1;
          const done = step > idx + 1;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx + 1)}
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
                <label className="text-sm font-medium text-[#1B1B1E]">Current Education Level</label>
                <select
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
                <label className="text-sm font-medium text-[#1B1B1E]">Board or University (optional)</label>
                <input
                  type="text"
                  value={boardOrUniversity}
                  onChange={(e) => setBoardOrUniversity(e.target.value)}
                  placeholder="e.g. CBSE, ICSE, State Board, SPPU"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Stream or Major (if chosen)</label>
                <input
                  type="text"
                  value={streamOrMajor}
                  onChange={(e) => setStreamOrMajor(e.target.value)}
                  placeholder="e.g. Science PCM, Commerce, B.Tech CSE"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Current Year or Semester</label>
                <input
                  type="text"
                  value={currentYear}
                  onChange={(e) => setCurrentYear(e.target.value)}
                  placeholder="e.g. 2nd Year · Sem 3"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Subjects You Enjoy</label>
                <input
                  type="text"
                  value={enjoyedSubjects}
                  onChange={(e) => setEnjoyedSubjects(e.target.value)}
                  placeholder="e.g. Mathematics, Computer Science, Economics"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Subjects You Find Challenging</label>
                <input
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
                <label className="text-sm font-medium text-[#1B1B1E]">Preferred Study / Work City (optional)</label>
                <input
                  type="text"
                  value={preferredLocation}
                  onChange={(e) => setPreferredLocation(e.target.value)}
                  placeholder="e.g. Pune, Bengaluru, Remote"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm text-[#1B1B1E] pt-6 cursor-pointer">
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
              <label className="text-sm font-medium text-[#1B1B1E]">Topics &amp; Activities You Enjoy (comma-separated)</label>
              <input
                type="text"
                value={interestsRaw}
                onChange={(e) => setInterestsRaw(e.target.value)}
                placeholder="e.g. Building practical tools, Puzzles, Teaching peers, Design"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#1B1B1E]">Career Areas You Are Curious About</label>
              <input
                type="text"
                value={careerCuriosityRaw}
                onChange={(e) => setCareerCuriosityRaw(e.target.value)}
                placeholder="e.g. Java Software Developer, Data Analyst, UI/UX Designer, Commerce & Finance"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Preferred Work Style</label>
                <select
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
                <label className="text-sm font-medium text-[#1B1B1E]">Preferred Learning Languages</label>
                <input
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
              <label className="text-sm font-medium text-[#1B1B1E]">Skills You Already Know (comma-separated)</label>
              <input
                type="text"
                value={knownSkillsRaw}
                onChange={(e) => setKnownSkillsRaw(e.target.value)}
                placeholder="e.g. Java Basics, SQL Basics, Beginner Python, Excel"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#1B1B1E]">Tools or Software Used (optional)</label>
              <input
                type="text"
                value={toolsUsedRaw}
                onChange={(e) => setToolsUsedRaw(e.target.value)}
                placeholder="e.g. VS Code, IntelliJ, GitHub, Canva, Tally"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#1B1B1E]">Projects Completed (optional)</label>
              <textarea
                rows={2}
                value={completedProjectsText}
                onChange={(e) => setCompletedProjectsText(e.target.value)}
                placeholder="Describe any school/college or personal projects you have tried"
                className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Courses / Certifications Completed</label>
                <input
                  type="text"
                  value={completedCertsText}
                  onChange={(e) => setCompletedCertsText(e.target.value)}
                  placeholder="e.g. SQLBolt, NPTEL Python"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Clubs, Competitions or Volunteering</label>
                <input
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
                Why we ask about budget &amp; time: Career Guide prioritizes free courses when budget is INR 0 and sizes daily roadmap tasks to fit your real schedule.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Short-Term Goal (next 3 months)</label>
                <input
                  type="text"
                  value={shortTermGoal}
                  onChange={(e) => setShortTermGoal(e.target.value)}
                  placeholder="e.g. Pick my Class 11 stream or build a JDBC project"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Long-Term Direction (if you have one)</label>
                <input
                  type="text"
                  value={longTermGoal}
                  onChange={(e) => setLongTermGoal(e.target.value)}
                  placeholder="e.g. Java Software Developer (leave blank if unsure)"
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Daily Study Time Available (minutes/day)</label>
                <input
                  type="number"
                  min={15}
                  max={480}
                  value={dailyStudyMinutes}
                  onChange={(e) => setDailyStudyMinutes(Number(e.target.value))}
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm font-mono tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Monthly Learning Budget (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={monthlyBudgetInr}
                  onChange={(e) => setMonthlyBudgetInr(Number(e.target.value))}
                  className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm font-mono tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#1B1B1E]">Preferred Mode for Events &amp; Internships</label>
                <select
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
                <label className="text-sm font-medium text-[#1B1B1E]">Location Preference for Events</label>
                <input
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

        {/* Wizard Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-[#E0E2EB]">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#C4C6CF] text-sm font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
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
              <span>{interpreting ? 'Generating Profile Summary...' : 'Save & Interpret Profile'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface ProfilePageProps {
  profile: StudentProfile | null;
  onProfileUpdated: (profile: StudentProfile) => void;
  onNavigate: (page: PageId) => void;
}

export function StudentProfilePage({ profile, onProfileUpdated, onNavigate }: ProfilePageProps) {
  const [interpreting, setInterpreting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [dailyMinutes, setDailyMinutes] = useState(profile?.dailyStudyMinutes || 30);
  const [longTermGoal, setLongTermGoal] = useState(profile?.longTermGoal || '');
  const [knownSkillsRaw, setKnownSkillsRaw] = useState((profile?.knownSkills || []).join(', '));
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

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
    try {
      const res = await apiRequest<{ profile: StudentProfile }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profile,
          dailyStudyMinutes: dailyMinutes,
          longTermGoal,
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
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C4C6CF]">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1B1E]">Student Profile</h1>
          <p className="text-sm text-[#44474E]">
            The context Career Guide uses to tailor your career suggestions, roadmap, and mentor advice.
          </p>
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
          <CheckCircle2 className="w-4 h-4 shrink-0" />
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
              onClick={() => setEditing((v) => !v)}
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
            <form onSubmit={handleQuickSave} className="flex flex-col gap-3">
              <label className="text-xs font-medium text-[#44474E]">
                Target Goal
                <input
                  type="text"
                  value={longTermGoal}
                  onChange={(e) => setLongTermGoal(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-sm text-[#1B1B1E]"
                />
              </label>
              <label className="text-xs font-medium text-[#44474E]">
                Daily Study Minutes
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
                className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-sm font-medium self-start cursor-pointer"
              >
                Save Quick Edits
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
