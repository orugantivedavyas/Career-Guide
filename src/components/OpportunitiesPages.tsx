import { useState } from 'react';
import { ExternalLink, Bookmark, Flag, AlertTriangle } from 'lucide-react';
import type {
  ApplicationStatus,
  HackathonItem,
  LearningResource,
  OpportunityItem,
} from '../types';
import { apiRequest, safeExternalHref } from '../lib/api';

interface HackathonsPageProps {
  hackathons: HackathonItem[];
  onRefresh: () => Promise<void>;
}

export function HackathonsPage({ hackathons, onRefresh }: HackathonsPageProps) {
  const [formatFilter, setFormatFilter] = useState<'All' | 'Online' | 'Offline' | 'Hybrid'>('All');
  const [search, setSearch] = useState('');
  const [notesDrafts, setNotesDrafts] = useState<Record<number, string>>({});
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = hackathons.filter((h) => {
    if (formatFilter !== 'All' && h.format !== formatFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        h.name.toLowerCase().includes(q) ||
        h.organizer.toLowerCase().includes(q) ||
        h.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  async function saveHackathon(
    h: HackathonItem,
    status: 'saved' | 'preparing' | 'participated' | 'completed' | null,
    reminderEnabled: boolean
  ) {
    setBusyId(h.id);
    setError('');
    try {
      await apiRequest(`/api/hackathons/${h.id}/save`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          outcomeNotes: notesDrafts[h.id] ?? h.outcomeNotes ?? '',
          reminderEnabled,
        }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update hackathon tracking.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Hackathon &amp; Competition Discovery</h1>
        <p className="text-sm text-[#44474E]">
          Explore competitions by format, skills, and eligibility. Clearly marked sample listings — confirm exact registration dates on official websites.
        </p>
      </header>

      <div className="p-3.5 rounded-lg bg-[#FEF3C7] text-[#78350F] text-xs flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong>Demo Catalog Notice:</strong> Sample/curated hackathon listings are displayed when a live event feed is not connected. Always verify live deadlines on the organizer&apos;s official page.
        </span>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EFEDF1] rounded-lg">
          {(['All', 'Online', 'Hybrid', 'Offline'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormatFilter(fmt)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                formatFilter === fmt
                  ? 'bg-white text-[#0F294A] shadow-sm'
                  : 'text-[#44474E] hover:text-[#1B1B1E]'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Search hackathons or skills"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search hackathons or skills..."
          className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm w-full sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#C4C6CF] rounded-xl p-8 text-center text-sm text-[#44474E]">
          No hackathons match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((h) => {
            const safeUrl = safeExternalHref(h.officialUrl);
            const busy = busyId === h.id;
            return (
              <article
                key={h.id}
                className="bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#44474E]">
                    <span>{h.organizer} · {h.format} · {h.location}</span>
                    <span className="font-mono text-[#B45309] font-medium">
                      Reg. Deadline: {h.registrationDeadline}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#0F294A]">{h.name}</h2>
                  <p className="text-sm text-[#44474E]">{h.description}</p>
                  <div className="text-xs text-[#1B1B1E] space-y-1">
                    <p><strong>Eligibility:</strong> {h.eligibility}</p>
                    <p><strong>Skills:</strong> {h.requiredSkills.join(', ')}</p>
                    <p><strong>Event Date:</strong> {h.eventDate} · <strong>Last Verified:</strong> {h.lastVerified}</p>
                  </div>
                </div>

                {h.savedStatus && (
                  <div className="p-3 rounded-lg bg-[#F5F3F6] flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <select
                        aria-label={`Hackathon tracking status for ${h.name}`}
                        disabled={busy}
                        value={h.savedStatus}
                        onChange={(e) =>
                          saveHackathon(
                            h,
                            e.target.value as 'saved' | 'preparing' | 'participated' | 'completed',
                            Boolean(h.reminderEnabled)
                          )
                        }
                        className="px-2.5 py-1 rounded border border-[#C4C6CF] bg-white text-xs"
                      >
                        <option value="saved">Saved</option>
                        <option value="preparing">Preparing Checklist</option>
                        <option value="participated">Participated</option>
                        <option value="completed">Completed</option>
                      </select>
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#1B1B1E] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={busy}
                          checked={Boolean(h.reminderEnabled)}
                          onChange={(e) => saveHackathon(h, h.savedStatus!, e.target.checked)}
                          className="rounded border-[#C4C6CF] text-[#0369A1]"
                        />
                        <span>Deadline reminder</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      aria-label={`Preparation notes for ${h.name}`}
                      value={notesDrafts[h.id] ?? h.outcomeNotes ?? ''}
                      onChange={(e) => setNotesDrafts((d) => ({ ...d, [h.id]: e.target.value }))}
                      onBlur={() => saveHackathon(h, h.savedStatus!, Boolean(h.reminderEnabled))}
                      placeholder="Prep checklist or outcome notes (e.g. formed 4-person team)"
                      className="px-2.5 py-1.5 rounded border border-[#C4C6CF] bg-white text-xs"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E0E2EB]">
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#0369A1] text-white text-xs font-medium hover:bg-[#0C4A6E]"
                    >
                      <span>Official Website</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-[#565F6E]">Website unavailable</span>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => saveHackathon(h, h.savedStatus ? null : 'saved', true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C4C6CF] text-xs font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] cursor-pointer disabled:opacity-60"
                  >
                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{h.savedStatus ? 'Unsave' : 'Save & Remind'}</span>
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

interface InternshipsPageProps {
  opportunities: OpportunityItem[];
  onRefresh: () => Promise<void>;
}

export function InternshipsPage({ opportunities, onRefresh }: InternshipsPageProps) {
  const [modeFilter, setModeFilter] = useState<'All' | 'Remote' | 'Hybrid' | 'Onsite'>('All');
  const [search, setSearch] = useState('');
  const [reportMsg, setReportMsg] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = opportunities.filter((o) => {
    if (modeFilter !== 'All' && o.workMode !== modeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.company.toLowerCase().includes(q) ||
        o.roleTitle.toLowerCase().includes(q) ||
        o.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  async function trackOpportunity(o: OpportunityItem, status: ApplicationStatus | null) {
    setBusyId(o.id);
    setError('');
    try {
      await apiRequest(`/api/opportunities/${o.id}/track`, {
        method: 'POST',
        body: JSON.stringify({ status, notes: o.applicationNotes || '', appliedDate: o.appliedDate || '' }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update opportunity tracking.');
    } finally {
      setBusyId(null);
    }
  }

  async function reportOpportunity(o: OpportunityItem) {
    setBusyId(o.id);
    setError('');
    try {
      await apiRequest('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          itemType: 'opportunity',
          itemId: o.id,
          reason: `Requested listing verification for ${o.company} — ${o.roleTitle}`,
        }),
      });
      setReportMsg(`Reported "${o.roleTitle}" at ${o.company} for review.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Internships &amp; Entry-Level Discovery</h1>
        <p className="text-sm text-[#44474E]">
          Personalized matching against your profile and skills. Never share passwords, payment fees, or unnecessary identity documents on external job forms.
        </p>
      </header>

      <div className="p-3.5 rounded-lg bg-[#FEF3C7] text-[#78350F] text-xs flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong>Demo Listings Notice:</strong> These records illustrate official vs third-party opportunity matching. Check active openings and exact eligibility directly on each employer&apos;s official career page.
        </span>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}
      {reportMsg && (
        <div className="p-3 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] text-xs">{reportMsg}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EFEDF1] rounded-lg">
          {(['All', 'Remote', 'Hybrid', 'Onsite'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                modeFilter === m
                  ? 'bg-white text-[#0F294A] shadow-sm'
                  : 'text-[#44474E] hover:text-[#1B1B1E]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Search internships by company, role, or skill"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search company, role, or skill..."
          className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm w-full sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#C4C6CF] rounded-xl p-8 text-center text-sm text-[#44474E]">
          No internships match your search or work-mode filter.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((o) => {
            const safeUrl = safeExternalHref(o.officialUrl);
            const busy = busyId === o.id;
            return (
              <article
                key={o.id}
                className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#44474E]">
                      <span className="font-semibold text-[#1B1B1E]">{o.company}</span>
                      <span>· {o.location} ({o.workMode})</span>
                      <span>· Source: {o.sourceName}</span>
                      <span>· Verified {o.lastVerified}</span>
                    </div>
                    <h2 className="text-lg font-bold text-[#0F294A] mt-1">{o.roleTitle}</h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {o.isThirdParty ? (
                      <span className="px-2.5 py-1 rounded bg-[#FEF3C7] text-[#78350F] text-xs font-medium">
                        Third-Party — Verify Employer
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded bg-[#D1FAE5] text-[#064E3B] text-xs font-medium">
                        Official Portal Source
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[#1B1B1E]">{o.description}</p>

                {o.matchReason && (
                  <div className="p-3 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] text-xs">
                    <strong>Why recommended:</strong> {o.matchReason}
                  </div>
                )}

                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-[#44474E]">
                  <div>
                    <dt className="font-semibold text-[#1B1B1E]">Required Skills</dt>
                    <dd>{o.requiredSkills.join(', ')}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#1B1B1E]">Education &amp; Eligibility</dt>
                    <dd>{o.educationReq} ({o.experienceReq})</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#1B1B1E]">Compensation &amp; Deadline</dt>
                    <dd>
                      {o.compensationStatus}: {o.compensationText || 'See official listing'} · Deadline: {o.deadline}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E0E2EB]">
                  <div className="flex flex-wrap items-center gap-2">
                    {safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-medium hover:bg-[#1E3A63]"
                      >
                        <span>Visit Official Careers Page</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-[#565F6E]">Careers link unavailable</span>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => trackOpportunity(o, o.applicationStatus ? null : 'Interested')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-xs font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] cursor-pointer disabled:opacity-60"
                    >
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{o.applicationStatus ? `Saved (${o.applicationStatus})` : 'Save & Track'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => reportOpportunity(o)}
                    className="inline-flex items-center gap-1 text-xs text-[#565F6E] hover:text-[#BA1A1A] cursor-pointer disabled:opacity-60"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Report Suspicious / Outdated</span>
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

interface SavedPageProps {
  resources: LearningResource[];
  hackathons: HackathonItem[];
  opportunities: OpportunityItem[];
  onRefresh: () => Promise<void>;
}

export function SavedOpportunitiesPage({
  resources,
  hackathons,
  opportunities,
  onRefresh,
}: SavedPageProps) {
  const [error, setError] = useState('');
  const savedRes = resources.filter((r) => r.isSaved);
  const savedHacks = hackathons.filter((h) => Boolean(h.savedStatus));
  const savedOpps = opportunities.filter((o) => Boolean(o.applicationStatus));

  async function runAction(fn: () => Promise<void>) {
    setError('');
    try {
      await fn();
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove saved item.');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Saved Opportunities &amp; Resources</h1>
        <p className="text-sm text-[#44474E]">
          Quick access to every internship, hackathon, and course you bookmarked.
        </p>
      </header>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col gap-3">
          <h2 className="text-base font-bold text-[#0F294A]">Saved Internships ({savedOpps.length})</h2>
          {savedOpps.length === 0 ? (
            <p className="text-xs text-[#44474E]">No saved internships yet.</p>
          ) : (
            savedOpps.map((o) => (
              <div key={o.id} className="p-3 rounded-lg border border-[#E0E2EB] text-xs space-y-1">
                <div className="font-semibold text-[#1B1B1E]">{o.roleTitle}</div>
                <div className="text-[#44474E]">{o.company} · Status: {o.applicationStatus}</div>
                <button
                  type="button"
                  onClick={() =>
                    runAction(() =>
                      apiRequest(`/api/opportunities/${o.id}/track`, {
                        method: 'POST',
                        body: JSON.stringify({ status: null }),
                      })
                    )
                  }
                  className="text-[#BA1A1A] hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </section>

        <section className="bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col gap-3">
          <h2 className="text-base font-bold text-[#0F294A]">Saved Hackathons ({savedHacks.length})</h2>
          {savedHacks.length === 0 ? (
            <p className="text-xs text-[#44474E]">No saved hackathons yet.</p>
          ) : (
            savedHacks.map((h) => (
              <div key={h.id} className="p-3 rounded-lg border border-[#E0E2EB] text-xs space-y-1">
                <div className="font-semibold text-[#1B1B1E]">{h.name}</div>
                <div className="text-[#44474E]">Deadline: {h.registrationDeadline}</div>
                <button
                  type="button"
                  onClick={() =>
                    runAction(() =>
                      apiRequest(`/api/hackathons/${h.id}/save`, {
                        method: 'POST',
                        body: JSON.stringify({ status: null }),
                      })
                    )
                  }
                  className="text-[#BA1A1A] hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </section>

        <section className="bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col gap-3">
          <h2 className="text-base font-bold text-[#0F294A]">Saved Courses ({savedRes.length})</h2>
          {savedRes.length === 0 ? (
            <p className="text-xs text-[#44474E]">No saved resources yet.</p>
          ) : (
            savedRes.map((r) => (
              <div key={r.id} className="p-3 rounded-lg border border-[#E0E2EB] text-xs space-y-1">
                <div className="font-semibold text-[#1B1B1E]">{r.title}</div>
                <div className="text-[#44474E]">{r.provider} · {r.isCompleted ? 'Completed' : 'In progress'}</div>
                <button
                  type="button"
                  onClick={() =>
                    runAction(() =>
                      apiRequest(`/api/resources/${r.id}/save`, {
                        method: 'POST',
                        body: JSON.stringify({ saved: false }),
                      })
                    )
                  }
                  className="text-[#BA1A1A] hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}

const APP_STATUSES: ApplicationStatus[] = [
  'Interested',
  'To review',
  'Preparing',
  'Applied',
  'Interview',
  'Closed',
  'Not selected',
  'Offer received',
];

export function ApplicationTrackerPage({
  opportunities,
  onRefresh,
}: {
  opportunities: OpportunityItem[];
  onRefresh: () => Promise<void>;
}) {
  const [error, setError] = useState('');
  const tracked = opportunities.filter((o) => Boolean(o.applicationStatus));

  async function updateApp(o: OpportunityItem, status: ApplicationStatus, notes: string, appliedDate: string) {
    setError('');
    try {
      await apiRequest(`/api/opportunities/${o.id}/track`, {
        method: 'POST',
        body: JSON.stringify({ status, notes, appliedDate }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update application.');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Application Tracker</h1>
        <p className="text-sm text-[#44474E]">
          Track internship and job applications manually after applying on official employer portals. Career Guide never submits applications automatically.
        </p>
      </header>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      {tracked.length === 0 ? (
        <div className="bg-white border border-[#C4C6CF] rounded-xl p-8 text-center text-sm text-[#44474E]">
          No tracked applications yet. Save an internship from Internships &amp; Jobs to begin tracking.
        </div>
      ) : (
        <div className="bg-white border border-[#C4C6CF] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E0E2EB] bg-[#F5F3F6] text-xs font-semibold text-[#44474E]">
                <th className="p-4">Role &amp; Company</th>
                <th className="p-4">Status</th>
                <th className="p-4">Applied Date</th>
                <th className="p-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEDF1]">
              {tracked.map((o) => (
                <tr key={o.id}>
                  <td className="p-4">
                    <div className="font-semibold text-[#0F294A]">{o.roleTitle}</div>
                    <div className="text-xs text-[#44474E]">{o.company} · {o.location}</div>
                  </td>
                  <td className="p-4">
                    <select
                      aria-label={`Application status for ${o.roleTitle}`}
                      value={o.applicationStatus || 'Interested'}
                      onChange={(e) =>
                        updateApp(
                          o,
                          e.target.value as ApplicationStatus,
                          o.applicationNotes || '',
                          o.appliedDate || ''
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[#C4C6CF] bg-white text-xs font-medium"
                    >
                      {APP_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4">
                    <input
                      type="date"
                      aria-label={`Applied date for ${o.roleTitle}`}
                      defaultValue={o.appliedDate || ''}
                      onBlur={(e) =>
                        updateApp(
                          o,
                          o.applicationStatus || 'Interested',
                          o.applicationNotes || '',
                          e.target.value
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[#C4C6CF] text-xs font-mono"
                    />
                  </td>
                  <td className="p-4">
                    <input
                      type="text"
                      aria-label={`Application notes for ${o.roleTitle}`}
                      defaultValue={o.applicationNotes || ''}
                      placeholder="Add interview or prep notes..."
                      onBlur={(e) =>
                        updateApp(
                          o,
                          o.applicationStatus || 'Interested',
                          e.target.value,
                          o.appliedDate || ''
                        )
                      }
                      className="w-full min-w-[200px] px-2.5 py-1.5 rounded-lg border border-[#E0E2EB] text-xs"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
