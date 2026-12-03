import { useState } from 'react';
import { ExternalLink, Bookmark, CheckCircle2, Flag } from 'lucide-react';
import type { LearningResource, ProjectItem, StudentProfile } from '../types';
import { apiRequest, safeExternalHref } from '../lib/api';

interface ProjectsPageProps {
  profile: StudentProfile | null;
  projects: ProjectItem[];
  onRefresh: () => Promise<void>;
}

export function ProjectsPage({ profile, projects, onRefresh }: ProjectsPageProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [search, setSearch] = useState('');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [repoDraft, setRepoDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filtered = projects.filter((p) => {
    const matchDiff = difficultyFilter === 'All' || p.difficulty === difficultyFilter;
    const matchSearch =
      !search.trim() ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.technologies.some((t) => t.toLowerCase().includes(search.toLowerCase())) ||
      p.targetCareer.toLowerCase().includes(search.toLowerCase());
    return matchDiff && matchSearch;
  });

  async function updateTracking(
    project: ProjectItem,
    status: 'saved' | 'in_progress' | 'completed' | null,
    completedMilestones: number[],
    repoUrl: string
  ) {
    setSaving(true);
    setError('');
    try {
      await apiRequest(`/api/projects/${project.id}/track`, {
        method: 'POST',
        body: JSON.stringify({ status, completedMilestones, repoUrl, notes: project.notes || '' }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update project progress.');
    } finally {
      setSaving(false);
    }
  }

  function openDetails(p: ProjectItem) {
    setSelectedProject(p);
    setRepoDraft(p.repoUrl || '');
  }

  const activeProject = selectedProject
    ? projects.find((p) => p.id === selectedProject.id) || selectedProject
    : null;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C4C6CF]">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1B1E]">Project Recommendations</h1>
          <p className="text-sm text-[#44474E]">
            Matched to your level and goal ({profile?.longTermGoal || 'All pathways'}). Build, test, and customize projects rather than copying tutorials.
          </p>
        </div>
      </header>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EFEDF1] rounded-lg">
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setDifficultyFilter(lvl)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                difficultyFilter === lvl
                  ? 'bg-white text-[#0F294A] shadow-sm'
                  : 'text-[#44474E] hover:text-[#1B1B1E]'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Search projects by technology or title"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by technology or title..."
          className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm w-full sm:w-64"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Project Cards */}
        <div className={`${activeProject ? 'lg:col-span-6' : 'lg:col-span-12'} grid grid-cols-1 ${activeProject ? '' : 'md:grid-cols-2'} gap-4`}>
          {filtered.map((p) => (
            <article
              key={p.id}
              className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                activeProject?.id === p.id ? 'border-[#0369A1]' : 'border-[#C4C6CF]'
              }`}
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[#44474E]">
                  <span>{p.difficulty} · Est. {p.estimatedHours} hrs · {p.targetCareer}</span>
                  {p.studentStatus && (
                    <span className="font-medium text-[#064E3B] bg-[#D1FAE5] px-2 py-0.5 rounded capitalize">
                      {p.studentStatus.replace('_', ' ')}
                    </span>
                  )}
                </div>
                <h2 className="text-base font-bold text-[#0F294A]">{p.title}</h2>
                <p className="text-sm text-[#44474E]">{p.description}</p>
                <p className="text-xs text-[#565F6E]">
                  <strong>Technologies:</strong> {p.technologies.join(' · ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E0E2EB]">
                <button
                  type="button"
                  onClick={() => openDetails(p)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0F294A] text-white text-xs font-medium hover:bg-[#1E3A63] cursor-pointer"
                >
                  Open Milestones &amp; Guide
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    updateTracking(
                      p,
                      p.studentStatus ? null : 'saved',
                      p.completedMilestones || [],
                      p.repoUrl || ''
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C4C6CF] text-xs font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{p.studentStatus ? 'Remove Saved' : 'Save Project'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Project Detail Drawer */}
        {activeProject && (
          <aside className="lg:col-span-6 bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4 sticky top-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0F294A]">{activeProject.title}</h2>
                <p className="text-xs text-[#44474E] mt-0.5">
                  {activeProject.difficulty} · {activeProject.estimatedHours} hrs estimated · Sample specification
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="text-xs font-medium text-[#0369A1] hover:underline cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="text-sm text-[#1B1B1E] space-y-2">
              <p><strong>Problem Statement:</strong> {activeProject.problemStatement}</p>
              <p><strong>Why It Helps:</strong> {activeProject.whyUseful}</p>
              <p><strong>Prerequisites:</strong> {activeProject.prerequisites.join(', ')}</p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#1B1B1E] mb-2">Step-by-step milestones</h3>
              <div className="flex flex-col gap-2">
                {activeProject.milestones.map((m, idx) => {
                  const doneList = activeProject.completedMilestones || [];
                  const checked = doneList.includes(idx);
                  return (
                    <label
                      key={idx}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#F5F3F6] text-xs text-[#1B1B1E] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? doneList.filter((i) => i !== idx)
                            : [...doneList, idx];
                          const nextStatus =
                            next.length === activeProject.milestones.length
                              ? 'completed'
                              : next.length > 0
                                ? 'in_progress'
                                : activeProject.studentStatus || 'saved';
                          updateTracking(activeProject, nextStatus, next, repoDraft);
                        }}
                        className="mt-0.5 rounded border-[#C4C6CF] text-[#0369A1]"
                      />
                      <span className={checked ? 'line-through opacity-65' : ''}>{m}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="text-xs text-[#44474E] space-y-1.5 pt-2 border-t border-[#E0E2EB]">
              <p><strong>Deliverables:</strong> {activeProject.deliverables.join(' · ')}</p>
              <p><strong>Testing Suggestions:</strong> {activeProject.testingTips}</p>
              <p><strong>README &amp; GitHub Guidance:</strong> {activeProject.githubGuidance}</p>
              <p><strong>Extensions:</strong> {activeProject.extensions.join(' · ')}</p>
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-[#E0E2EB]">
              <label className="text-xs font-medium text-[#1B1B1E]">
                Your GitHub Repository Link
                <input
                  type="url"
                  value={repoDraft}
                  onChange={(e) => setRepoDraft(e.target.value)}
                  placeholder="https://github.com/username/project"
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-xs"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Project status for ${activeProject.title}`}
                  disabled={saving}
                  value={activeProject.studentStatus || 'in_progress'}
                  onChange={(e) =>
                    updateTracking(
                      activeProject,
                      e.target.value as 'saved' | 'in_progress' | 'completed',
                      activeProject.completedMilestones || [],
                      repoDraft
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-[#C4C6CF] text-xs bg-white"
                >
                  <option value="saved">Saved</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    updateTracking(
                      activeProject,
                      activeProject.studentStatus || 'in_progress',
                      activeProject.completedMilestones || [],
                      repoDraft
                    )
                  }
                  className="px-3.5 py-1.5 rounded-lg bg-[#0369A1] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Repo & Progress'}
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

interface CoursesPageProps {
  resources: LearningResource[];
  onRefresh: () => Promise<void>;
}

export function CoursesPage({ resources, onRefresh }: CoursesPageProps) {
  const [freeOnly, setFreeOnly] = useState(false);
  const [certOnly, setCertOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [reportNotice, setReportNotice] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = resources.filter((r) => {
    if (freeOnly && !r.isFreeContent) return false;
    if (certOnly && !r.hasCertificate) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.provider.toLowerCase().includes(q) ||
        r.skillsCovered.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  async function toggleSave(r: LearningResource) {
    setBusyId(r.id);
    setError('');
    try {
      await apiRequest(`/api/resources/${r.id}/save`, {
        method: 'POST',
        body: JSON.stringify({ saved: !r.isSaved, completed: r.isCompleted }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update saved resource.');
    } finally {
      setBusyId(null);
    }
  }

  async function toggleComplete(r: LearningResource) {
    setBusyId(r.id);
    setError('');
    try {
      await apiRequest(`/api/resources/${r.id}/save`, {
        method: 'POST',
        body: JSON.stringify({ saved: true, completed: !r.isCompleted }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark course complete.');
    } finally {
      setBusyId(null);
    }
  }

  async function reportItem(r: LearningResource) {
    setBusyId(r.id);
    setError('');
    try {
      await apiRequest('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          itemType: 'resource',
          itemId: r.id,
          reason: `Flagged for pricing/link review on "${r.title}"`,
        }),
      });
      setReportNotice(`Reported "${r.title}" for admin verification.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Courses &amp; Learning Resources</h1>
        <p className="text-sm text-[#44474E]">
          Curated free and reputable resources. Certificate fees and pricing are stated honestly — always confirm on the official provider page.
        </p>
      </header>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}
      {reportNotice && (
        <div className="p-3 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] text-xs">{reportNotice}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1B1B1E] cursor-pointer">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="rounded border-[#C4C6CF] text-[#0369A1]"
            />
            <span>Free learning content only</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1B1B1E] cursor-pointer">
            <input
              type="checkbox"
              checked={certOnly}
              onChange={(e) => setCertOnly(e.target.checked)}
              className="rounded border-[#C4C6CF] text-[#0369A1]"
            />
            <span>Certificate available</span>
          </label>
        </div>

        <input
          type="search"
          aria-label="Search courses or skills"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search courses or skills..."
          className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm w-full sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#C4C6CF] rounded-xl p-8 text-center text-sm text-[#44474E]">
          No courses match your current search or filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((r) => {
            const safeUrl = safeExternalHref(r.officialUrl);
            const busy = busyId === r.id;
            return (
              <article
                key={r.id}
                className="bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#44474E]">
                    <span>{r.provider} · {r.resourceType} · {r.level}</span>
                    <span className="font-mono">Checked {r.lastChecked}</span>
                  </div>
                  <h2 className="text-base font-bold text-[#0F294A]">{r.title}</h2>
                  <p className="text-xs text-[#44474E]">
                    <strong>Skills:</strong> {r.skillsCovered.join(', ')}
                  </p>
                  <div className="text-xs text-[#1B1B1E] space-y-1">
                    <p><strong>Duration:</strong> {r.durationText} · <strong>Language:</strong> {r.language}</p>
                    <p>
                      <strong>Cost:</strong> {r.priceText} ·{' '}
                      <strong>Certificate:</strong>{' '}
                      {!r.hasCertificate
                        ? 'Not offered'
                        : r.certificateFree === true
                          ? 'Available (Free)'
                          : r.certificateFree === false
                            ? 'Available (Paid)'
                            : 'Check provider'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E0E2EB]">
                  <div className="flex items-center gap-2">
                    {safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0369A1] text-white text-xs font-medium hover:bg-[#0C4A6E]"
                      >
                        <span>Official Link</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-[#565F6E]">Link unavailable</span>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => toggleSave(r)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-60 ${
                        r.isSaved
                          ? 'bg-[#E0F2FE] border-[#0369A1] text-[#0C4A6E]'
                          : 'border-[#C4C6CF] text-[#1B1B1E] hover:bg-[#F5F3F6]'
                      }`}
                    >
                      {r.isSaved ? 'Saved' : 'Save'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => toggleComplete(r)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-60 ${
                        r.isCompleted
                          ? 'bg-[#D1FAE5] border-[#047857] text-[#064E3B]'
                          : 'border-[#C4C6CF] text-[#1B1B1E] hover:bg-[#F5F3F6]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{r.isCompleted ? 'Completed' : 'Mark Done'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => reportItem(r)}
                    title="Report outdated info"
                    className="text-xs text-[#565F6E] hover:text-[#BA1A1A] inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Report</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
