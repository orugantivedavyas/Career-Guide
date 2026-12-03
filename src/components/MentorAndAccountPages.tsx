import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, Plus, Send, Shield, Download, Trash2, Check } from 'lucide-react';
import type {
  AiConversation,
  AiMessage,
  NotificationItem,
  NotificationPreferences,
  PageId,
  Roadmap,
  StudentProfile,
  User,
} from '../types';
import { apiRequest } from '../lib/api';

interface MentorPageProps {
  profile: StudentProfile | null;
  roadmap: Roadmap | null;
  onNavigate: (page: PageId) => void;
}

export function MentorPage({ profile, roadmap, onNavigate }: MentorPageProps) {
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function loadConversations() {
    const res = await apiRequest<{ conversations: AiConversation[] }>('/api/mentor/conversations');
    setConversations(res.conversations);
    if (res.conversations.length > 0 && !activeConvId) {
      setActiveConvId(res.conversations[0].id);
    }
  }

  useEffect(() => {
    loadConversations().catch((err) => {
      setError(err instanceof Error ? err.message : 'Could not load conversations.');
    });
  }, []);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    apiRequest<{ messages: AiMessage[] }>(`/api/mentor/conversations/${activeConvId}/messages`)
      .then((res) => setMessages(res.messages))
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Could not load conversation messages.');
      });
  }, [activeConvId]);

  async function handleNewTopic() {
    setError('');
    try {
      const res = await apiRequest<{ conversation: AiConversation }>('/api/mentor/conversations', {
        method: 'POST',
        body: JSON.stringify({ title: 'New Career Topic' }),
      });
      setConversations((prev) => [res.conversation, ...prev]);
      setActiveConvId(res.conversation.id);
      setMessages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start a new topic.');
    }
  }

  async function sendPrompt(text: string) {
    if (!text.trim()) return;
    setSending(true);
    setError('');
    const optimisticUser: AiMessage = {
      id: Date.now(),
      conversationId: activeConvId || 0,
      userId: 0,
      role: 'user',
      content: text.trim(),
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setInput('');
    try {
      const res = await apiRequest<{ conversationId: number; reply: string }>('/api/mentor/chat', {
        method: 'POST',
        body: JSON.stringify({ conversationId: activeConvId, message: text.trim() }),
      });
      if (!activeConvId) {
        setActiveConvId(res.conversationId);
        await loadConversations();
      }
      const msgRes = await apiRequest<{ messages: AiMessage[] }>(
        `/api/mentor/conversations/${res.conversationId}/messages`
      );
      setMessages(msgRes.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mentor could not respond.');
    } finally {
      setSending(false);
    }
  }

  const completedCount = roadmap?.tasks.filter((t) => t.status === 'completed').length ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#C4C6CF]">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1B1E]">Context-Aware AI Career Mentor</h1>
          <p className="text-sm text-[#44474E]">
            Grounded in your saved profile, roadmap progress, and study time — not a generic chatbot.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="text-xs font-medium text-[#0369A1] hover:underline self-start sm:self-auto cursor-pointer"
        >
          Review / Edit Context Used for Personalization
        </button>
      </header>

      <div className="p-3.5 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] text-xs">
        <strong>Active Context:</strong> {profile?.educationLevel || 'Student'} · Goal:{' '}
        {roadmap?.careerGoal || profile?.longTermGoal || 'Exploring'} · {profile?.dailyStudyMinutes || 30} mins/day ·{' '}
        {completedCount}/{roadmap?.tasks.length ?? 0} roadmap tasks completed · Known skills:{' '}
        {profile?.knownSkills.join(', ') || 'None specified'}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Conversation History Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-[#C4C6CF] rounded-xl p-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleNewTopic}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-medium hover:bg-[#1E3A63] cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Topic</span>
          </button>

          <div className="flex flex-col gap-1 max-h-96 overflow-y-auto">
            {conversations.length === 0 ? (
              <p className="text-xs text-[#44474E] p-2">Start your first topic by sending a message.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveConvId(c.id)}
                  className={`px-3 py-2 rounded-lg text-left text-xs font-medium truncate cursor-pointer ${
                    c.id === activeConvId
                      ? 'bg-[#E0F2FE] text-[#0C4A6E]'
                      : 'text-[#1B1B1E] hover:bg-[#F5F3F6]'
                  }`}
                >
                  {c.title}
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Active Chat Thread */}
        <section className="lg:col-span-8 bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col gap-4 min-h-[460px]">
          <div className="flex flex-wrap gap-2">
            {[
              'What should I learn next based on my roadmap?',
              'I only have 30 minutes daily — adjust my weekly plan',
              'Review my recent progress and suggest a project step',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => sendPrompt(prompt)}
                className="px-3 py-1.5 rounded-lg bg-[#F5F3F6] hover:bg-[#E9E7EB] text-xs font-medium text-[#1B1B1E] cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-xs">
              {error}
            </div>
          )}

          <div className="flex-1 flex flex-col gap-3 max-h-[380px] overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="p-6 text-center text-sm text-[#44474E]">
                Ask a specific question about your career options, daily schedule, or next roadmap milestone.
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-lg text-sm whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#0F294A] text-white self-end max-w-[85%]'
                      : 'bg-[#F5F3F6] text-[#1B1B1E] self-start max-w-[92%]'
                  }`}
                >
                  {m.content}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex items-center gap-2 pt-3 border-t border-[#E0E2EB]"
          >
            <input
              type="text"
              aria-label="Message AI Career Mentor"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask your AI Career Mentor..."
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0369A1] text-white text-sm font-medium hover:bg-[#0C4A6E] cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{sending ? 'Sending...' : 'Send'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export function NotificationsPage({
  notifications,
  preferences,
  onRefresh,
}: {
  notifications: NotificationItem[];
  preferences: NotificationPreferences | null;
  onRefresh: () => Promise<void>;
}) {
  const [prefs, setPrefs] = useState<NotificationPreferences>(
    preferences || {
      userId: 0,
      dailyReminders: true,
      deadlineAlerts: true,
      weeklyDigest: true,
      quietStart: '22:00',
      quietEnd: '07:00',
    }
  );
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [markingId, setMarkingId] = useState<number | null>(null);

  useEffect(() => {
    if (preferences) {
      setPrefs(preferences);
    }
  }, [preferences]);

  async function markRead(id: number) {
    setMarkingId(id);
    setError('');
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark notification as read.');
    } finally {
      setMarkingId(null);
    }
  }

  async function savePrefs(e: FormEvent) {
    e.preventDefault();
    setSavingPrefs(true);
    setError('');
    setSavedMsg('');
    try {
      await apiRequest('/api/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify(prefs),
      });
      setSavedMsg('Notification preferences updated.');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update preferences.');
    } finally {
      setSavingPrefs(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Notifications &amp; Reminders</h1>
        <p className="text-sm text-[#44474E]">
          Optional alerts for roadmap milestones, deadlines, and weekly progress reviews.
        </p>
      </header>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-3">
          <h2 className="text-base font-bold text-[#0F294A]">Recent Alerts</h2>
          {notifications.length === 0 ? (
            <p className="text-sm text-[#44474E]">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-lg border flex items-start justify-between gap-3 ${
                  n.isRead ? 'border-[#E0E2EB] bg-[#FAF9FC]' : 'border-[#0369A1] bg-[#E0F2FE]/40'
                }`}
              >
                <div>
                  <h3 className="text-sm font-semibold text-[#1B1B1E]">{n.title}</h3>
                  <p className="text-xs text-[#44474E] mt-1">{n.body}</p>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    disabled={markingId === n.id}
                    onClick={() => markRead(n.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#C4C6CF] text-xs font-medium text-[#1B1B1E] shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{markingId === n.id ? 'Saving...' : 'Mark Read'}</span>
                  </button>
                )}
              </div>
            ))
          )}
        </section>

        <form
          onSubmit={savePrefs}
          className="lg:col-span-5 bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4"
        >
          <h2 className="text-base font-bold text-[#0F294A]">Reminder Preferences</h2>
          {savedMsg && <div className="p-2.5 rounded bg-[#D1FAE5] text-[#064E3B] text-xs">{savedMsg}</div>}

          <label className="flex items-center gap-2.5 text-sm text-[#1B1B1E] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.dailyReminders}
              onChange={(e) => setPrefs((p) => ({ ...p, dailyReminders: e.target.checked }))}
              className="rounded border-[#C4C6CF] text-[#0369A1]"
            />
            <span>Daily learning task reminders</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-[#1B1B1E] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.deadlineAlerts}
              onChange={(e) => setPrefs((p) => ({ ...p, deadlineAlerts: e.target.checked }))}
              className="rounded border-[#C4C6CF] text-[#0369A1]"
            />
            <span>Hackathon &amp; internship deadline alerts</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-[#1B1B1E] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.weeklyDigest}
              onChange={(e) => setPrefs((p) => ({ ...p, weeklyDigest: e.target.checked }))}
              className="rounded border-[#C4C6CF] text-[#0369A1]"
            />
            <span>Weekly progress review summary</span>
          </label>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <label className="text-xs font-medium text-[#44474E]">
              Quiet Hours Start
              <input
                type="time"
                value={prefs.quietStart}
                onChange={(e) => setPrefs((p) => ({ ...p, quietStart: e.target.value }))}
                className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#C4C6CF] text-sm font-mono"
              />
            </label>
            <label className="text-xs font-medium text-[#44474E]">
              Quiet Hours End
              <input
                type="time"
                value={prefs.quietEnd}
                onChange={(e) => setPrefs((p) => ({ ...p, quietEnd: e.target.value }))}
                className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#C4C6CF] text-sm font-mono"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={savingPrefs}
            className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-sm font-medium cursor-pointer self-start disabled:opacity-60"
          >
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function SettingsPrivacyPage({
  user,
  onAccountDeleted,
}: {
  user: User;
  onAccountDeleted: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  async function handleExportData() {
    setExporting(true);
    setError('');
    try {
      const data = await apiRequest<Record<string, unknown>>('/api/account/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `career-guide-export-${user.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export your data.');
    } finally {
      setExporting(false);
    }
  }

  async function handleDeleteAccount() {
    setError('');
    try {
      await apiRequest('/api/account', { method: 'DELETE' });
      onAccountDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete account.');
    }
  }

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Settings &amp; Privacy Controls</h1>
        <p className="text-sm text-[#44474E]">
          Manage your student data, privacy commitments, and account controls.
        </p>
      </header>

      <section className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-3">
        <h2 className="text-base font-bold text-[#0F294A]">Account Information</h2>
        <p className="text-sm text-[#1B1B1E]"><strong>Name:</strong> {user.fullName}</p>
        <p className="text-sm text-[#1B1B1E]"><strong>Email:</strong> {user.email}</p>
        <p className="text-sm text-[#1B1B1E]"><strong>Role:</strong> {user.role}</p>
      </section>

      <section className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-3">
        <h2 className="text-base font-bold text-[#0F294A]">Privacy &amp; Safety Commitments</h2>
        <ul className="list-disc pl-5 text-sm text-[#44474E] space-y-1.5">
          <li>Your profile is private to your account and never exposed publicly or sold to third parties.</li>
          <li>Career Guide does not request passwords for external sites or submit applications automatically.</li>
          <li>Always verify admission criteria and job postings directly on official institutional websites.</li>
        </ul>
        <div className="pt-2">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#C4C6CF] text-sm font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{exporting ? 'Preparing Export...' : 'Download My Data (JSON)'}</span>
          </button>
        </div>
      </section>

      <section className="bg-white border border-[#BA1A1A]/40 rounded-xl p-6 flex flex-col gap-3">
        <h2 className="text-base font-bold text-[#BA1A1A]">Delete Account</h2>
        <p className="text-sm text-[#44474E]">
          Permanently remove your profile, roadmaps, skills, and saved items from Career Guide.
        </p>
        {error && <div className="p-2.5 rounded bg-[#FFDAD6] text-[#93000A] text-xs">{error}</div>}
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm font-medium cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete My Account</span>
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="px-4 py-2 rounded-lg bg-[#BA1A1A] text-white text-sm font-medium cursor-pointer"
            >
              Confirm Permanent Deletion
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 rounded-lg border border-[#C4C6CF] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export function AdminConsolePage({
  onRoleUpgraded,
}: {
  onRoleUpgraded: (user: User, token: string) => void;
}) {
  const [bootstrap, setBootstrap] = useState<{
    isAdmin: boolean;
    envConfigured: boolean;
    needsFirstRunClaim: boolean;
  } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [overview, setOverview] = useState<{
    stats: { totalStudents: number; totalRoadmaps: number; completedTasks: number };
    resources: Array<Record<string, unknown>>;
    opportunities: Array<Record<string, unknown>>;
    reports: Array<Record<string, unknown>>;
    auditLogs: Array<Record<string, unknown>>;
  } | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newProvider, setNewProvider] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newPrice, setNewPrice] = useState('Free');
  const [actionError, setActionError] = useState('');
  const [addingResource, setAddingResource] = useState(false);

  async function loadAdmin() {
    setActionError('');
    const status = await apiRequest<{
      isAdmin: boolean;
      envConfigured: boolean;
      needsFirstRunClaim: boolean;
    }>('/api/admin/bootstrap-status');
    setBootstrap(status);
    if (status.isAdmin) {
      const data = await apiRequest<typeof overview>('/api/admin/overview');
      setOverview(data);
    }
  }

  useEffect(() => {
    loadAdmin().catch((err) => {
      setAuthError(err instanceof Error ? err.message : 'Could not verify admin status.');
    });
  }, []);

  async function handleClaimAdmin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/admin/claim-or-verify', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      onRoleUpgraded(res.user, res.token);
      setPasscode('');
      await loadAdmin();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Verification failed.');
    }
  }

  async function handleAddResource(e: FormEvent) {
    e.preventDefault();
    setActionError('');
    setAddingResource(true);
    try {
      await apiRequest('/api/admin/resources', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          provider: newProvider,
          officialUrl: newUrl,
          priceText: newPrice,
        }),
      });
      setNewTitle('');
      setNewProvider('');
      setNewUrl('');
      await loadAdmin();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not add resource.');
    } finally {
      setAddingResource(false);
    }
  }

  async function toggleOutdated(itemType: string, itemId: number, current: boolean) {
    setActionError('');
    try {
      await apiRequest('/api/admin/toggle-outdated', {
        method: 'POST',
        body: JSON.stringify({ itemType, itemId, isOutdated: !current }),
      });
      await loadAdmin();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update listing status.');
    }
  }

  async function resolveReport(id: number, status: 'resolved' | 'dismissed') {
    setActionError('');
    try {
      await apiRequest(`/api/admin/reports/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      await loadAdmin();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not resolve report.');
    }
  }

  if (!bootstrap && authError) {
    return (
      <div role="alert" className="p-6 rounded-xl bg-[#FFDAD6] text-[#93000A] text-sm">
        {authError}
      </div>
    );
  }

  if (!bootstrap) {
    return <div className="p-6 text-sm text-[#44474E]">Loading admin verification...</div>;
  }

  if (!bootstrap.isAdmin) {
    return (
      <div className="max-w-md mx-auto bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#0F294A]" aria-hidden="true" />
          <h1 className="text-lg font-bold text-[#0F294A]">Protected Admin Content Console</h1>
        </div>
        <p className="text-sm text-[#44474E]">
          {bootstrap.needsFirstRunClaim
            ? 'No admin passcode is configured yet. Choose an admin passcode (6+ characters) to claim the administrator role for content moderation.'
            : 'Enter the administrator passcode to access content moderation and aggregate analytics.'}
        </p>
        {authError && (
          <div role="alert" className="p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-xs">
            {authError}
          </div>
        )}
        <form onSubmit={handleClaimAdmin} className="flex flex-col gap-3">
          <input
            type="password"
            aria-label="Administrator passcode"
            required
            minLength={6}
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder={bootstrap.needsFirstRunClaim ? 'Set admin passcode (min 6 chars)' : 'Enter admin passcode'}
            className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-sm font-medium cursor-pointer"
          >
            {bootstrap.needsFirstRunClaim ? 'Claim Admin Access' : 'Verify Admin Passcode'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Admin Content Management</h1>
        <p className="text-sm text-[#44474E]">
          Manage resource records, mark outdated opportunities, resolve student reports, and review aggregate anonymized usage.
        </p>
      </header>

      {actionError && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {actionError}
        </div>
      )}

      {overview && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#C4C6CF] rounded-xl p-5">
              <div className="text-xs text-[#44474E]">Registered Students</div>
              <div className="text-2xl font-bold text-[#0F294A] tabular-nums mt-1">
                {overview.stats.totalStudents}
              </div>
            </div>
            <div className="bg-white border border-[#C4C6CF] rounded-xl p-5">
              <div className="text-xs text-[#44474E]">Roadmaps Created</div>
              <div className="text-2xl font-bold text-[#0F294A] tabular-nums mt-1">
                {overview.stats.totalRoadmaps}
              </div>
            </div>
            <div className="bg-white border border-[#C4C6CF] rounded-xl p-5">
              <div className="text-xs text-[#44474E]">Completed Learning Tasks</div>
              <div className="text-2xl font-bold text-[#0F294A] tabular-nums mt-1">
                {overview.stats.completedTasks}
              </div>
            </div>
          </section>

          <form
            onSubmit={handleAddResource}
            className="bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-wrap items-end gap-3"
          >
            <label className="flex-1 min-w-[180px] text-xs font-medium text-[#44474E]">
              Resource Title
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-sm text-[#1B1B1E]"
              />
            </label>
            <label className="w-40 text-xs font-medium text-[#44474E]">
              Provider
              <input
                type="text"
                required
                value={newProvider}
                onChange={(e) => setNewProvider(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-sm text-[#1B1B1E]"
              />
            </label>
            <label className="flex-1 min-w-[200px] text-xs font-medium text-[#44474E]">
              Official URL
              <input
                type="url"
                required
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-sm text-[#1B1B1E]"
              />
            </label>
            <label className="w-36 text-xs font-medium text-[#44474E]">
              Price
              <input
                type="text"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C4C6CF] text-sm text-[#1B1B1E]"
              />
            </label>
            <button
              type="submit"
              disabled={addingResource}
              className="px-4 py-2 rounded-lg bg-[#0369A1] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              {addingResource ? 'Adding...' : 'Add Resource'}
            </button>
          </form>

          {/* Student Reports */}
          <section className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-3">
            <h2 className="text-base font-bold text-[#0F294A]">User-Reported Listings ({overview.reports.length})</h2>
            {overview.reports.length === 0 ? (
              <p className="text-xs text-[#44474E]">No user reports submitted.</p>
            ) : (
              overview.reports.map((rep) => (
                <div key={String(rep.id)} className="p-3 rounded-lg border border-[#E0E2EB] flex items-center justify-between gap-3 text-xs">
                  <div>
                    <strong>{String(rep.item_type)} #{String(rep.item_id)}:</strong> {String(rep.reason)} · Status: {String(rep.status)}
                  </div>
                  {rep.status === 'open' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => resolveReport(Number(rep.id), 'resolved')}
                        className="px-2.5 py-1 rounded bg-[#D1FAE5] text-[#064E3B] cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveReport(Number(rep.id), 'dismissed')}
                        className="px-2.5 py-1 rounded bg-[#EFEDF1] text-[#1B1B1E] cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>

          {/* Opportunity & Resource Status Management */}
          <section className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-3">
            <h2 className="text-base font-bold text-[#0F294A]">Opportunity &amp; Resource Status</h2>
            <div className="divide-y divide-[#EFEDF1] text-xs">
              {overview.opportunities.map((o) => (
                <div key={String(o.id)} className="py-2.5 flex items-center justify-between gap-3">
                  <span>
                    <strong>{String(o.role_title)}</strong> at {String(o.company)} (Verified {String(o.last_verified)})
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleOutdated('opportunity', Number(o.id), Boolean(o.is_outdated))}
                    className="px-2.5 py-1 rounded border border-[#C4C6CF] cursor-pointer"
                  >
                    {o.is_outdated ? 'Restore Active' : 'Mark Outdated'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
