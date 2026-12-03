import { useState, type FormEvent } from 'react';
import { Sparkles, ExternalLink, Plus, CheckCircle2 } from 'lucide-react';
import type {
  Roadmap,
  RoadmapTask,
  SkillStatus,
  StudentProfile,
  StudentSkill,
  TaskStatus,
} from '../types';
import { apiRequest, safeExternalHref } from '../lib/api';

interface RoadmapPageProps {
  profile: StudentProfile | null;
  roadmap: Roadmap | null;
  onRoadmapUpdated: (roadmap: Roadmap) => void;
}

export function RoadmapPage({ profile, roadmap, onRoadmapUpdated }: RoadmapPageProps) {
  const [goalInput, setGoalInput] = useState(
    roadmap?.careerGoal || profile?.longTermGoal || 'Java Software Developer'
  );
  const [generating, setGenerating] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [evidenceDraft, setEvidenceDraft] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const tasks = roadmap?.tasks || [];
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  // Group tasks by phase
  const phasesMap = new Map<number, { title: string; items: RoadmapTask[] }>();
  for (const t of tasks) {
    if (!phasesMap.has(t.phaseNumber)) {
      phasesMap.set(t.phaseNumber, { title: t.phaseTitle, items: [] });
    }
    phasesMap.get(t.phaseNumber)!.items.push(t);
  }
  const phases = Array.from(phasesMap.entries()).sort((a, b) => a[0] - b[0]);

  const weeklyMinutesBudget = (roadmap?.dailyMinutes || profile?.dailyStudyMinutes || 30) * 7;

  async function handleGenerateRoadmap(e: FormEvent) {
    e.preventDefault();
    if (!goalInput.trim()) return;
    setGenerating(true);
    setError('');
    setStatusMessage('');
    try {
      const res = await apiRequest<{ roadmap: Roadmap; preservedCompletedCount: number }>(
        '/api/roadmap/generate',
        {
          method: 'POST',
          body: JSON.stringify({ careerGoal: goalInput.trim() }),
        }
      );
      onRoadmapUpdated(res.roadmap);
      setStatusMessage(
        `Roadmap updated for ${goalInput.trim()}. ${res.preservedCompletedCount} previously completed task(s) were preserved.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleStatusChange(task: RoadmapTask, nextStatus: TaskStatus) {
    setError('');
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>(`/api/roadmap/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      onRoadmapUpdated(res.roadmap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update task.');
    }
  }

  async function handleSaveNotes(task: RoadmapTask) {
    setError('');
    setSavingNotes(true);
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>(`/api/roadmap/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: task.status,
          notes: noteDraft,
          evidenceLink: evidenceDraft,
        }),
      });
      onRoadmapUpdated(res.roadmap);
      setExpandedTaskId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save task notes.');
    } finally {
      setSavingNotes(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#C4C6CF]">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1B1E]">Personalized Career Roadmap</h1>
          <p className="text-sm text-[#44474E]">
            {roadmap
              ? `${roadmap.careerGoal} · Weekly budget: ${weeklyMinutesBudget} mins/week (${roadmap.dailyMinutes} mins/day)`
              : 'Generate a staged plan matched to your starting point and daily study time.'}
          </p>
        </div>

        <form onSubmit={handleGenerateRoadmap} className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <input
            type="text"
            aria-label="Target career goal"
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder="Target role (e.g. Java Software Developer)"
            className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm w-full sm:w-64"
          />
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0369A1] hover:bg-[#0C4A6E] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{generating ? 'Building Roadmap...' : roadmap ? 'Adapt / Change Goal' : 'Generate Roadmap'}</span>
          </button>
        </form>
      </header>

      {statusMessage && (
        <div className="p-3.5 rounded-lg bg-[#D1FAE5] text-[#064E3B] text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      {roadmap ? (
        <>
          {/* Roadmap Summary & Assumptions */}
          <section className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F294A]">Starting Point &amp; Plan Assumptions</h2>
                <p className="text-sm text-[#1B1B1E] mt-1">{roadmap.startingPoint}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-2xl font-bold text-[#0369A1] tabular-nums">{pct}%</span>
                <p className="font-mono text-xs text-[#44474E] tabular-nums">
                  {completedCount} / {tasks.length} tasks complete
                </p>
              </div>
            </div>
            {roadmap.assumptions.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-[#44474E] space-y-1">
                {roadmap.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            )}
          </section>

          {/* Phases & Tasks */}
          <div className="flex flex-col gap-6">
            {phases.map(([phaseNum, phase]) => {
              const phaseDone = phase.items.filter((i) => i.status === 'completed').length;
              return (
                <section
                  key={phaseNum}
                  className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4"
                >
                  <header className="flex items-center justify-between gap-3 pb-3 border-b border-[#E0E2EB]">
                    <h2 className="text-lg font-bold text-[#0F294A]">{phase.title}</h2>
                    <span className="font-mono text-xs text-[#44474E] tabular-nums">
                      {phaseDone} / {phase.items.length} done
                    </span>
                  </header>

                  <div className="flex flex-col divide-y divide-[#EFEDF1]">
                    {phase.items.map((task) => {
                      const isExpanded = expandedTaskId === task.id;
                      return (
                        <div key={task.id} className="py-4 flex flex-col gap-3">
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3
                                  className={`text-sm font-semibold ${
                                    task.status === 'completed'
                                      ? 'line-through text-[#565F6E]'
                                      : 'text-[#1B1B1E]'
                                  }`}
                                >
                                  {task.title}
                                </h3>
                                <span className="font-mono text-xs text-[#44474E] tabular-nums">
                                  · {task.estimatedMinutes} mins
                                </span>
                              </div>
                              <p className="text-xs text-[#44474E] mt-1">{task.description}</p>
                              <p className="text-xs text-[#565F6E] mt-1">
                                <strong>Completion criteria:</strong> {task.completionCriteria}
                              </p>
                              {task.resourceTitle && (() => {
                                const safeResUrl = safeExternalHref(task.resourceUrl);
                                return (
                                  <p className="text-xs text-[#0369A1] mt-1 flex items-center gap-1.5">
                                    <span>Resource: {task.resourceTitle}</span>
                                    {safeResUrl && (
                                      <a
                                        href={safeResUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-0.5 underline"
                                      >
                                        <span>Open</span>
                                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                      </a>
                                    )}
                                  </p>
                                );
                              })()}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                aria-label={`Status for ${task.title}`}
                                value={task.status}
                                onChange={(e) => handleStatusChange(task, e.target.value as TaskStatus)}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                                  task.status === 'completed'
                                    ? 'bg-[#D1FAE5] border-[#047857] text-[#064E3B]'
                                    : task.status === 'in_progress'
                                      ? 'bg-[#E0F2FE] border-[#0369A1] text-[#0C4A6E]'
                                      : task.status === 'blocked'
                                        ? 'bg-[#FEF3C7] border-[#B45309] text-[#78350F]'
                                        : 'bg-white border-[#C4C6CF] text-[#1B1B1E]'
                                }`}
                              >
                                <option value="not_started">Not started</option>
                                <option value="in_progress">In progress</option>
                                <option value="blocked">Blocked</option>
                                <option value="completed">Completed</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isExpanded) {
                                    setExpandedTaskId(null);
                                  } else {
                                    setExpandedTaskId(task.id);
                                    setNoteDraft(task.notes);
                                    setEvidenceDraft(task.evidenceLink);
                                  }
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-[#C4C6CF] text-xs font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] cursor-pointer"
                              >
                                {isExpanded ? 'Close' : 'Notes'}
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="p-4 rounded-lg bg-[#F5F3F6] flex flex-col gap-3">
                              <label className="text-xs font-medium text-[#1B1B1E]">
                                Learning Notes
                                <textarea
                                  rows={2}
                                  value={noteDraft}
                                  onChange={(e) => setNoteDraft(e.target.value)}
                                  placeholder="What did you practice or find tricky?"
                                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm"
                                />
                              </label>
                              <label className="text-xs font-medium text-[#1B1B1E]">
                                Evidence / GitHub Link (optional)
                                <input
                                  type="url"
                                  value={evidenceDraft}
                                  onChange={(e) => setEvidenceDraft(e.target.value)}
                                  placeholder="https://github.com/..."
                                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm"
                                />
                              </label>
                              <button
                                type="button"
                                disabled={savingNotes}
                                onClick={() => handleSaveNotes(task)}
                                className="self-start px-3.5 py-1.5 rounded-lg bg-[#0F294A] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                              >
                                {savingNotes ? 'Saving...' : 'Save Task Notes'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <div className="bg-white border border-[#C4C6CF] rounded-xl p-8 text-center">
          <p className="text-sm text-[#44474E]">
            Enter a career goal above and click &quot;Generate Roadmap&quot; to create your personalized staged plan.
          </p>
        </div>
      )}
    </div>
  );
}

interface SkillGapProps {
  profile: StudentProfile | null;
  skills: StudentSkill[];
  onSkillsUpdated: () => Promise<void>;
}

export function SkillGapPage({ profile, skills, onSkillsUpdated }: SkillGapProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [addingSkill, setAddingSkill] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [newCategory, setNewCategory] = useState('Technical');
  const [error, setError] = useState('');

  async function handleAnalyzeGap() {
    setAnalyzing(true);
    setError('');
    try {
      await apiRequest('/api/skills/analyze', {
        method: 'POST',
        body: JSON.stringify({ careerGoal: profile?.longTermGoal || 'Software Developer' }),
      });
      await onSkillsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Skill gap analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleAddSkill(e: FormEvent) {
    e.preventDefault();
    if (!newSkill.trim()) return;
    setError('');
    setAddingSkill(true);
    try {
      await apiRequest('/api/skills', {
        method: 'POST',
        body: JSON.stringify({
          skillName: newSkill.trim(),
          category: newCategory,
          status: 'learning',
          targetRole: profile?.longTermGoal || 'General',
        }),
      });
      setNewSkill('');
      await onSkillsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add skill.');
    } finally {
      setAddingSkill(false);
    }
  }

  async function handleUpdateSkill(skill: StudentSkill, status: SkillStatus, evidenceUrl: string) {
    try {
      await apiRequest(`/api/skills/${skill.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, evidenceUrl }),
      });
      await onSkillsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update skill.');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C4C6CF]">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1B1E]">Skill Gap Analyzer</h1>
          <p className="text-sm text-[#44474E]">
            Compare what you know against <strong>{profile?.longTermGoal || 'your target career'}</strong>. Self-reported skills are never marked verified without project evidence.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAnalyzeGap}
          disabled={analyzing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0369A1] text-white text-sm font-medium hover:bg-[#0C4A6E] cursor-pointer disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>{analyzing ? 'Analyzing Gaps...' : 'Analyze Skill Gaps with AI'}</span>
        </button>
      </header>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      {/* Add Skill Form */}
      <form
        onSubmit={handleAddSkill}
        className="bg-white border border-[#C4C6CF] rounded-xl p-4 flex flex-wrap items-center gap-3"
      >
        <input
          type="text"
          aria-label="New skill name"
          value={newSkill}
          onChange={(e) => setNewSkill(e.target.value)}
          placeholder="Add a skill (e.g. JDBC, REST APIs, Excel Pivot Tables)"
          className="w-full sm:flex-1 sm:min-w-[220px] px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-sm"
        />
        <select
          aria-label="Skill category"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm"
        >
          <option value="Technical">Technical</option>
          <option value="Database">Database</option>
          <option value="Tooling">Tooling</option>
          <option value="Communication">Communication</option>
        </select>
        <button
          type="submit"
          disabled={addingSkill}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F294A] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{addingSkill ? 'Adding...' : 'Add Skill'}</span>
        </button>
      </form>

      {/* Skills Table */}
      <div className="bg-white border border-[#C4C6CF] rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#E0E2EB] bg-[#F5F3F6] text-xs font-semibold text-[#44474E]">
              <th className="p-4">Skill &amp; Why It Matters</th>
              <th className="p-4">Category</th>
              <th className="p-4">Proficiency Status</th>
              <th className="p-4">Evidence / Project Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEDF1]">
            {skills.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-[#44474E]">
                  No skills added yet. Click &quot;Analyze Skill Gaps with AI&quot; or add a skill above.
                </td>
              </tr>
            ) : (
              skills.map((sk) => (
                <tr key={sk.id} className="hover:bg-[#FAF9FC]">
                  <td className="p-4">
                    <div className="font-medium text-[#1B1B1E]">{sk.skillName}</div>
                    {sk.whyItMatters && (
                      <div className="text-xs text-[#44474E] mt-0.5">{sk.whyItMatters}</div>
                    )}
                  </td>
                  <td className="p-4 text-xs text-[#44474E]">{sk.category}</td>
                  <td className="p-4">
                    <select
                      aria-label={`Status for ${sk.skillName}`}
                      value={sk.status}
                      onChange={(e) => handleUpdateSkill(sk, e.target.value as SkillStatus, sk.evidenceUrl)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#C4C6CF] bg-white text-xs font-medium cursor-pointer"
                    >
                      <option value="not_started">Not started</option>
                      <option value="learning">Learning</option>
                      <option value="practised">Practised</option>
                      <option value="demonstrated">Demonstrated</option>
                    </select>
                  </td>
                  <td className="p-4">
                    <input
                      type="url"
                      aria-label={`Evidence URL for ${sk.skillName}`}
                      defaultValue={sk.evidenceUrl}
                      placeholder="Paste repo or demo URL"
                      onBlur={(e) => {
                        if (e.target.value !== sk.evidenceUrl) {
                          handleUpdateSkill(sk, sk.status, e.target.value);
                        }
                      }}
                      className="w-full min-w-[180px] px-2.5 py-1.5 rounded-lg border border-[#E0E2EB] text-xs"
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
