import crypto from 'node:crypto';
import { Router } from 'express';
import { db, parseJsonArray, parseJsonNumberArray } from './db.ts';
import {
  AuthenticatedRequest,
  clearSessionCookie,
  createRateLimiter,
  hashPassword,
  requireAdmin,
  requireAuth,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from './auth.ts';
import {
  AiServiceError,
  analyzeSkillGapWithAi,
  askCareerMentorWithAi,
  compareCareersWithAi,
  generateCareerDirections,
  generateRoadmapWithAi,
  interpretStudentProfile,
} from './ai.ts';
import type { ApplicationStatus, SkillStatus, TaskStatus } from '../src/types.ts';

export const apiRouter = Router();

const authLimiter = createRateLimiter(60, 15 * 60 * 1000);
const aiLimiter = createRateLimiter(25, 10 * 60 * 1000);

function getAdminSecretHash(): string | null {
  const row = db
    .prepare("SELECT value FROM admin_config WHERE key = 'admin_passcode_hash'")
    .get() as { value: string } | undefined;
  return row?.value ?? null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateOptionalHttpUrl(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') return { ok: true, value: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length > 500) {
    return { ok: false, error: 'URL must be 500 characters or fewer.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'Only http:// and https:// URLs are allowed.' };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'Please enter a valid http:// or https:// URL.' };
  }
}

function getProfileRow(userId: number) {
  const row = db
    .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    userId: Number(row.user_id),
    educationLevel: String(row.education_level || ''),
    boardOrUniversity: String(row.board_or_university || ''),
    streamOrMajor: String(row.stream_or_major || ''),
    currentYear: String(row.current_year || ''),
    enjoyedSubjects: String(row.enjoyed_subjects || ''),
    challengingSubjects: String(row.challenging_subjects || ''),
    preferredLocation: String(row.preferred_location || ''),
    willingToRelocate: Boolean(row.willing_to_relocate),
    interests: parseJsonArray(row.interests_json as string),
    careerCuriosity: parseJsonArray(row.career_curiosity_json as string),
    workStyle: String(row.work_style || ''),
    preferredLanguages: parseJsonArray(row.preferred_languages_json as string),
    knownSkills: parseJsonArray(row.known_skills_json as string),
    toolsUsed: parseJsonArray(row.tools_used_json as string),
    completedProjectsText: String(row.completed_projects_text || ''),
    completedCertsText: String(row.completed_certs_text || ''),
    experienceText: String(row.experience_text || ''),
    shortTermGoal: String(row.short_term_goal || ''),
    longTermGoal: String(row.long_term_goal || ''),
    dailyStudyMinutes: Number(row.daily_study_minutes || 30),
    monthlyBudgetInr: Number(row.monthly_budget_inr || 0),
    studyMode: (String(row.study_mode || 'online') as 'online' | 'offline' | 'hybrid'),
    eventLocationPref: String(row.event_location_pref || ''),
    profileSummary: String(row.profile_summary || ''),
    unknowns: parseJsonArray(row.unknowns_json as string),
    onboardingCompleted: Boolean(row.onboarding_completed),
    updatedAt: String(row.updated_at || ''),
  };
}

function getActiveRoadmapForUser(userId: number) {
  const roadmap = db
    .prepare('SELECT * FROM roadmaps WHERE user_id = ? AND is_active = 1 ORDER BY id DESC LIMIT 1')
    .get(userId) as Record<string, unknown> | undefined;
  if (!roadmap) return null;

  const taskRows = db
    .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? AND user_id = ? ORDER BY phase_number ASC, sort_order ASC, id ASC')
    .all(Number(roadmap.id), userId) as Array<Record<string, unknown>>;

  return {
    id: Number(roadmap.id),
    userId: Number(roadmap.user_id),
    careerGoal: String(roadmap.career_goal),
    startingPoint: String(roadmap.starting_point),
    assumptions: parseJsonArray(roadmap.assumptions_json as string),
    dailyMinutes: Number(roadmap.daily_minutes || 30),
    isActive: Boolean(roadmap.is_active),
    createdAt: String(roadmap.created_at),
    updatedAt: String(roadmap.updated_at),
    tasks: taskRows.map((t) => ({
      id: Number(t.id),
      roadmapId: Number(t.roadmap_id),
      userId: Number(t.user_id),
      phaseNumber: Number(t.phase_number),
      phaseTitle: String(t.phase_title),
      title: String(t.title),
      description: String(t.description),
      estimatedMinutes: Number(t.estimated_minutes),
      prerequisites: parseJsonArray(t.prerequisites_json as string),
      completionCriteria: String(t.completion_criteria || ''),
      resourceTitle: String(t.resource_title || ''),
      resourceUrl: String(t.resource_url || ''),
      status: String(t.status) as TaskStatus,
      notes: String(t.notes || ''),
      evidenceLink: String(t.evidence_link || ''),
      sortOrder: Number(t.sort_order),
      updatedAt: String(t.updated_at),
    })),
  };
}

// ---------- AUTH ROUTES ----------
apiRouter.post('/auth/register', authLimiter, (req, res) => {
  const { email, fullName, password } = req.body ?? {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
  const rawPass = typeof password === 'string' ? password : '';

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 160) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (cleanName.length < 2 || cleanName.length > 100) {
    res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
    return;
  }
  if (rawPass.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    return;
  }

  const passwordHash = hashPassword(rawPass);
  const insert = db
    .prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(cleanEmail, cleanName, passwordHash, 'student');
  const userId = Number(insert.lastInsertRowid);

  db.prepare('INSERT INTO student_profiles (user_id) VALUES (?)').run(userId);
  db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)').run(userId);
  db.prepare(
    'INSERT INTO notifications (user_id, title, body, category) VALUES (?, ?, ?, ?)'
  ).run(
    userId,
    'Welcome to Career Guide',
    'Complete your short onboarding profile so we can suggest tailored career directions and build your roadmap.',
    'milestone'
  );

  const token = signSessionToken(userId, cleanEmail, 'student', cleanName);
  setSessionCookie(req, res, token);
  res.status(201).json({
    token,
    user: { id: userId, email: cleanEmail, fullName: cleanName, role: 'student', createdAt: new Date().toISOString() },
  });
});

apiRouter.post('/auth/login', authLimiter, (req, res) => {
  const { email, password } = req.body ?? {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPass = typeof password === 'string' ? password : '';

  if (!cleanEmail || !rawPass) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db
    .prepare('SELECT id, email, full_name, password_hash, role, created_at FROM users WHERE email = ?')
    .get(cleanEmail) as
    | { id: number; email: string; full_name: string; password_hash: string; role: 'student' | 'admin'; created_at: string }
    | undefined;

  if (!user || !verifyPassword(rawPass, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signSessionToken(user.id, user.email, user.role, user.full_name);
  setSessionCookie(req, res, token);
  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      createdAt: user.created_at,
    },
  });
});

apiRouter.post('/auth/demo-login', authLimiter, (req, res) => {
  const user = db
    .prepare('SELECT id, email, full_name, role, created_at FROM users WHERE email = ?')
    .get('aarav.kulkarni@demo.edu') as
    | { id: number; email: string; full_name: string; role: 'student' | 'admin'; created_at: string }
    | undefined;

  if (!user) {
    res.status(404).json({ error: 'Demo student profile not available.' });
    return;
  }

  const token = signSessionToken(user.id, user.email, user.role, user.full_name);
  setSessionCookie(req, res, token);
  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      createdAt: user.created_at,
    },
  });
});

apiRouter.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

apiRouter.post('/auth/request-reset', authLimiter, (req, res) => {
  const cleanEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const user = db.prepare('SELECT id, role FROM users WHERE email = ?').get(cleanEmail) as
    | { id: number; role: 'student' | 'admin' }
    | undefined;
  if (!user) {
    res.json({
      message: 'If an account matches this email, password reset instructions have been processed.',
    });
    return;
  }
  const allowLocalPreviewCode =
    process.env.NODE_ENV !== 'production' &&
    !process.env.VERCEL &&
    user.role !== 'admin';

  if (!allowLocalPreviewCode) {
    res.json({
      message:
        'Password reset emails require an email delivery service in production. If you are testing with the demo account, use the Demo Student sign-in button.',
    });
    return;
  }

  const resetToken = crypto.randomBytes(12).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)').run(
    user.id,
    resetToken,
    expiresAt
  );
  res.json({
    message: 'Reset code generated (valid 30 minutes) for local development testing.',
    previewResetCode: resetToken,
  });
});

apiRouter.post('/auth/confirm-reset', authLimiter, (req, res) => {
  const { email, resetCode, newPassword } = req.body ?? {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const code = typeof resetCode === 'string' ? resetCode.trim() : '';
  const pass = typeof newPassword === 'string' ? newPassword : '';
  if (!cleanEmail || !code || pass.length < 8) {
    res.status(400).json({ error: 'Email, reset code, and a new password (8+ chars) are required.' });
    return;
  }
  const row = db
    .prepare(
      `SELECT pr.id, pr.user_id, pr.expires_at, pr.used
       FROM password_resets pr
       JOIN users u ON u.id = pr.user_id
       WHERE u.email = ? AND pr.token = ?
       ORDER BY pr.id DESC LIMIT 1`
    )
    .get(cleanEmail, code) as { id: number; user_id: number; expires_at: string; used: number } | undefined;

  if (!row || row.used || new Date(row.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Invalid or expired reset code.' });
    return;
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(pass), row.user_id);
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(row.id);
  res.json({ message: 'Password updated. You can now sign in with your new password.' });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.authUser });
});

// Admin bootstrap status & claim/elevate
apiRouter.get('/admin/bootstrap-status', requireAuth, (req: AuthenticatedRequest, res) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const claimed = Boolean(getAdminSecretHash());
  res.json({
    isAdmin: req.authUser?.role === 'admin',
    envConfigured,
    needsFirstRunClaim: !envConfigured && !claimed,
  });
});

apiRouter.post('/admin/claim-or-verify', requireAuth, authLimiter, (req: AuthenticatedRequest, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 6) {
    res.status(400).json({ error: 'Admin passcode must be at least 6 characters.' });
    return;
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const storedHash = getAdminSecretHash();

  if (envPass && envPass.length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(403).json({ error: 'Incorrect admin passcode.' });
      return;
    }
  } else if (storedHash) {
    if (!verifyPassword(passcode, storedHash)) {
      res.status(403).json({ error: 'Incorrect admin passcode.' });
      return;
    }
  } else {
    // First-run atomic bootstrap
    const hash = hashPassword(passcode);
    db.prepare(
      "INSERT OR IGNORE INTO admin_config (key, value) VALUES ('admin_passcode_hash', ?)"
    ).run(hash);
  }

  db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(req.authUser!.id);
  const token = signSessionToken(req.authUser!.id, req.authUser!.email, 'admin', req.authUser!.fullName);
  setSessionCookie(req, res, token);
  res.json({
    token,
    user: { ...req.authUser!, role: 'admin' },
  });
});

// ---------- PROFILE & ONBOARDING ----------
apiRouter.get('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const profile = getProfileRow(req.authUser!.id);
  res.json({ profile });
});

apiRouter.put('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const p = req.body ?? {};
  const dailyMinutes = Math.max(10, Math.min(480, Number(p.dailyStudyMinutes ?? 30)));
  const budget = Math.max(0, Number(p.monthlyBudgetInr ?? 0));

  db.prepare(`
    INSERT INTO student_profiles (
      user_id, education_level, board_or_university, stream_or_major, current_year,
      enjoyed_subjects, challenging_subjects, preferred_location, willing_to_relocate,
      interests_json, career_curiosity_json, work_style, preferred_languages_json,
      known_skills_json, tools_used_json, completed_projects_text, completed_certs_text,
      experience_text, short_term_goal, long_term_goal, daily_study_minutes,
      monthly_budget_inr, study_mode, event_location_pref, profile_summary,
      unknowns_json, onboarding_completed, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET
      education_level = excluded.education_level,
      board_or_university = excluded.board_or_university,
      stream_or_major = excluded.stream_or_major,
      current_year = excluded.current_year,
      enjoyed_subjects = excluded.enjoyed_subjects,
      challenging_subjects = excluded.challenging_subjects,
      preferred_location = excluded.preferred_location,
      willing_to_relocate = excluded.willing_to_relocate,
      interests_json = excluded.interests_json,
      career_curiosity_json = excluded.career_curiosity_json,
      work_style = excluded.work_style,
      preferred_languages_json = excluded.preferred_languages_json,
      known_skills_json = excluded.known_skills_json,
      tools_used_json = excluded.tools_used_json,
      completed_projects_text = excluded.completed_projects_text,
      completed_certs_text = excluded.completed_certs_text,
      experience_text = excluded.experience_text,
      short_term_goal = excluded.short_term_goal,
      long_term_goal = excluded.long_term_goal,
      daily_study_minutes = excluded.daily_study_minutes,
      monthly_budget_inr = excluded.monthly_budget_inr,
      study_mode = excluded.study_mode,
      event_location_pref = excluded.event_location_pref,
      profile_summary = student_profiles.profile_summary,
      unknowns_json = student_profiles.unknowns_json,
      onboarding_completed = excluded.onboarding_completed,
      updated_at = datetime('now')
  `).run(
    userId,
    String(p.educationLevel || ''),
    String(p.boardOrUniversity || ''),
    String(p.streamOrMajor || ''),
    String(p.currentYear || ''),
    String(p.enjoyedSubjects || ''),
    String(p.challengingSubjects || ''),
    String(p.preferredLocation || ''),
    p.willingToRelocate ? 1 : 0,
    JSON.stringify(Array.isArray(p.interests) ? p.interests : []),
    JSON.stringify(Array.isArray(p.careerCuriosity) ? p.careerCuriosity : []),
    String(p.workStyle || ''),
    JSON.stringify(Array.isArray(p.preferredLanguages) ? p.preferredLanguages : ['English']),
    JSON.stringify(Array.isArray(p.knownSkills) ? p.knownSkills : []),
    JSON.stringify(Array.isArray(p.toolsUsed) ? p.toolsUsed : []),
    String(p.completedProjectsText || ''),
    String(p.completedCertsText || ''),
    String(p.experienceText || ''),
    String(p.shortTermGoal || ''),
    String(p.longTermGoal || ''),
    dailyMinutes,
    budget,
    String(p.studyMode || 'online'),
    String(p.eventLocationPref || ''),
    '',
    '[]',
    p.onboardingCompleted ? 1 : 0
  );

  // Sync known skills into student_skills if not present
  if (Array.isArray(p.knownSkills)) {
    const upsertSkill = db.prepare(`
      INSERT INTO student_skills (user_id, skill_name, category, status, why_it_matters, target_role)
      VALUES (?, ?, 'Self-Reported', 'practised', 'Reported during onboarding profile setup.', ?)
      ON CONFLICT(user_id, skill_name) DO NOTHING
    `);
    for (const sk of p.knownSkills) {
      const clean = String(sk).trim();
      if (clean) {
        upsertSkill.run(userId, clean, String(p.longTermGoal || 'General'));
      }
    }
  }

  // Update active roadmap daily minutes if changed
  db.prepare('UPDATE roadmaps SET daily_minutes = ?, updated_at = datetime(\'now\') WHERE user_id = ? AND is_active = 1')
    .run(dailyMinutes, userId);

  res.json({ profile: getProfileRow(userId) });
});

apiRouter.post('/profile/interpret', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const profile = getProfileRow(userId);
  if (!profile) {
    res.status(404).json({ error: 'Student profile not found.' });
    return;
  }
  try {
    const result = await interpretStudentProfile(profile);
    db.prepare(
      "UPDATE student_profiles SET profile_summary = ?, unknowns_json = ?, updated_at = datetime('now') WHERE user_id = ?"
    ).run(result.profileSummary, JSON.stringify(result.unknowns), userId);
    res.json({ profile: getProfileRow(userId) });
  } catch (err) {
    res.status(err instanceof AiServiceError ? err.status : 502).json({
      error: err instanceof Error ? err.message : 'Could not interpret profile.',
    });
  }
});

function getCareerDirectionsForUser(userId: number) {
  const rows = db
    .prepare('SELECT * FROM career_directions WHERE user_id = ? ORDER BY is_selected DESC, id ASC')
    .all(userId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    userId: Number(r.user_id),
    title: String(r.title),
    shortDescription: String(r.short_description),
    fitReason: String(r.fit_reason),
    requiredEducation: String(r.required_education),
    coreSkills: parseJsonArray(r.core_skills_json as string),
    entryRoles: parseJsonArray(r.entry_roles_json as string),
    sampleProjects: parseJsonArray(r.sample_projects_json as string),
    studyRoutes: parseJsonArray(r.study_routes_json as string),
    estimatedEffort: String(r.estimated_effort),
    challengesTradeoffs: String(r.challenges_tradeoffs),
    uncertaintiesToVerify: String(r.uncertainties_to_verify),
    adjacentOptions: parseJsonArray(r.adjacent_options_json as string),
    lowRiskExperiments: parseJsonArray(r.low_risk_experiments_json as string),
    isSelected: Boolean(r.is_selected),
    createdAt: String(r.created_at),
  }));
}

// ---------- CAREER DISCOVERY & COMPARISON ----------
apiRouter.get('/careers', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    directions: getCareerDirectionsForUser(req.authUser!.id),
  });
});

apiRouter.post('/careers/discover', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const profile = getProfileRow(userId);
  if (!profile) {
    res.status(404).json({ error: 'Complete your student profile first.' });
    return;
  }
  try {
    const directions = await generateCareerDirections(profile);
    db.prepare('DELETE FROM career_directions WHERE user_id = ?').run(userId);
    const insert = db.prepare(`
      INSERT INTO career_directions (
        user_id, title, short_description, fit_reason, required_education,
        core_skills_json, entry_roles_json, sample_projects_json, study_routes_json,
        estimated_effort, challenges_tradeoffs, uncertainties_to_verify,
        adjacent_options_json, low_risk_experiments_json, is_selected
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);
    for (const d of directions) {
      insert.run(
        userId,
        d.title,
        d.shortDescription,
        d.fitReason,
        d.requiredEducation,
        JSON.stringify(d.coreSkills),
        JSON.stringify(d.entryRoles),
        JSON.stringify(d.sampleProjects),
        JSON.stringify(d.studyRoutes),
        d.estimatedEffort,
        d.challengesTradeoffs,
        d.uncertaintiesToVerify,
        JSON.stringify(d.adjacentOptions),
        JSON.stringify(d.lowRiskExperiments)
      );
    }
    const updated = db
      .prepare('SELECT * FROM career_directions WHERE user_id = ? ORDER BY id ASC')
      .all(userId) as Array<Record<string, unknown>>;
    res.json({
      directions: updated.map((r) => ({
        id: Number(r.id),
        userId: Number(r.user_id),
        title: String(r.title),
        shortDescription: String(r.short_description),
        fitReason: String(r.fit_reason),
        requiredEducation: String(r.required_education),
        coreSkills: parseJsonArray(r.core_skills_json as string),
        entryRoles: parseJsonArray(r.entry_roles_json as string),
        sampleProjects: parseJsonArray(r.sample_projects_json as string),
        studyRoutes: parseJsonArray(r.study_routes_json as string),
        estimatedEffort: String(r.estimated_effort),
        challengesTradeoffs: String(r.challenges_tradeoffs),
        uncertaintiesToVerify: String(r.uncertainties_to_verify),
        adjacentOptions: parseJsonArray(r.adjacent_options_json as string),
        lowRiskExperiments: parseJsonArray(r.low_risk_experiments_json as string),
        isSelected: Boolean(r.is_selected),
        createdAt: String(r.created_at),
      })),
    });
  } catch (err) {
    res.status(err instanceof AiServiceError ? err.status : 502).json({
      error: err instanceof Error ? err.message : 'Career discovery failed.',
    });
  }
});

apiRouter.post('/careers/select', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const careerId = Number(req.body?.careerId);
  const customTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';

  if (careerId) {
    const target = db
      .prepare('SELECT id, title FROM career_directions WHERE id = ? AND user_id = ?')
      .get(careerId, userId) as { id: number; title: string } | undefined;
    if (!target) {
      res.status(404).json({ error: 'Career direction not found.' });
      return;
    }
    db.prepare('UPDATE career_directions SET is_selected = 0 WHERE user_id = ?').run(userId);
    db.prepare('UPDATE career_directions SET is_selected = 1 WHERE id = ? AND user_id = ?').run(careerId, userId);
    db.prepare("UPDATE student_profiles SET long_term_goal = ?, updated_at = datetime('now') WHERE user_id = ?").run(
      target.title,
      userId
    );
    res.json({ selectedTitle: target.title });
    return;
  }

  if (customTitle) {
    db.prepare("UPDATE student_profiles SET long_term_goal = ?, updated_at = datetime('now') WHERE user_id = ?").run(
      customTitle,
      userId
    );
    res.json({ selectedTitle: customTitle });
    return;
  }

  res.status(400).json({ error: 'Career selection is required.' });
});

apiRouter.post('/careers/compare', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
  const titles = Array.isArray(req.body?.careerTitles)
    ? req.body.careerTitles.map(String).filter(Boolean).slice(0, 3)
    : [];
  if (titles.length < 2) {
    res.status(400).json({ error: 'Select 2 or 3 career paths to compare.' });
    return;
  }
  const profile = getProfileRow(req.authUser!.id) || {};
  try {
    const comparison = await compareCareersWithAi(profile, titles);
    res.json({ comparison });
  } catch (err) {
    res.status(err instanceof AiServiceError ? err.status : 502).json({
      error: err instanceof Error ? err.message : 'Career comparison failed.',
    });
  }
});

// ---------- ROADMAP ----------
apiRouter.get('/roadmap', requireAuth, (req: AuthenticatedRequest, res) => {
  const roadmap = getActiveRoadmapForUser(req.authUser!.id);
  const archived = db
    .prepare('SELECT id, career_goal, created_at, updated_at FROM roadmaps WHERE user_id = ? AND is_active = 0 ORDER BY id DESC')
    .all(req.authUser!.id);
  res.json({ roadmap, archived });
});

apiRouter.post('/roadmap/generate', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const careerGoal = typeof req.body?.careerGoal === 'string' ? req.body.careerGoal.trim() : '';
  if (!careerGoal) {
    res.status(400).json({ error: 'Target career goal is required.' });
    return;
  }
  const profile = getProfileRow(userId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  // Preserve completed tasks from any prior active roadmap
  const completedRows = db
    .prepare("SELECT title FROM roadmap_tasks WHERE user_id = ? AND status = 'completed'")
    .all(userId) as Array<{ title: string }>;
  const completedTitles = completedRows.map((r) => r.title);

  try {
    const generated = await generateRoadmapWithAi(profile, careerGoal, completedTitles);

    db.prepare('UPDATE roadmaps SET is_active = 0 WHERE user_id = ?').run(userId);
    const insRoadmap = db
      .prepare(
        'INSERT INTO roadmaps (user_id, career_goal, starting_point, assumptions_json, daily_minutes, is_active) VALUES (?, ?, ?, ?, ?, 1)'
      )
      .run(
        userId,
        careerGoal,
        generated.startingPoint,
        JSON.stringify(generated.assumptions),
        profile.dailyStudyMinutes || 30
      );
    const roadmapId = Number(insRoadmap.lastInsertRowid);

    const insTask = db.prepare(`
      INSERT INTO roadmap_tasks (
        roadmap_id, user_id, phase_number, phase_title, title, description,
        estimated_minutes, prerequisites_json, completion_criteria, resource_title,
        resource_url, status, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    generated.tasks.forEach((t, idx) => {
      const alreadyDone = completedTitles.some(
        (c) => c.toLowerCase() === t.title.trim().toLowerCase()
      );
      insTask.run(
        roadmapId,
        userId,
        Math.max(1, Number(t.phaseNumber || 1)),
        String(t.phaseTitle || 'Phase 1'),
        String(t.title),
        String(t.description || ''),
        Math.max(15, Number(t.estimatedMinutes || 30)),
        JSON.stringify(Array.isArray(t.prerequisites) ? t.prerequisites : []),
        String(t.completionCriteria || ''),
        String(t.resourceTitle || ''),
        String(t.resourceUrl || ''),
        alreadyDone ? 'completed' : 'not_started',
        idx + 1
      );
    });

    db.prepare("UPDATE student_profiles SET long_term_goal = ?, updated_at = datetime('now') WHERE user_id = ?").run(
      careerGoal,
      userId
    );
    db.prepare(
      'INSERT INTO notifications (user_id, title, body, category) VALUES (?, ?, ?, ?)'
    ).run(
      userId,
      `Roadmap created for ${careerGoal}`,
      `Your ${generated.tasks.length}-step plan is tailored to ${profile.dailyStudyMinutes} mins/day.`,
      'milestone'
    );

    res.json({
      roadmap: getActiveRoadmapForUser(userId),
      preservedCompletedCount: completedTitles.length,
    });
  } catch (err) {
    res.status(err instanceof AiServiceError ? err.status : 502).json({
      error: err instanceof Error ? err.message : 'Roadmap generation failed.',
    });
  }
});

apiRouter.patch('/roadmap/tasks/:taskId', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const taskId = Number(req.params.taskId);
  const { status, notes, evidenceLink } = req.body ?? {};

  const existing = db
    .prepare('SELECT * FROM roadmap_tasks WHERE id = ? AND user_id = ?')
    .get(taskId, userId) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Roadmap task not found.' });
    return;
  }

  const allowedStatuses: TaskStatus[] = ['not_started', 'in_progress', 'blocked', 'completed'];
  const nextStatus = allowedStatuses.includes(status) ? status : (existing.status as TaskStatus);
  const nextNotes = typeof notes === 'string' ? notes : String(existing.notes || '');
  let nextEvidence = String(existing.evidence_link || '');
  if (evidenceLink !== undefined) {
    const urlCheck = validateOptionalHttpUrl(evidenceLink);
    if (!urlCheck.ok) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }
    nextEvidence = urlCheck.value;
  }

  db.prepare(
    "UPDATE roadmap_tasks SET status = ?, notes = ?, evidence_link = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
  ).run(nextStatus, nextNotes, nextEvidence, taskId, userId);

  // Log study minutes when transitioning to completed
  if (nextStatus === 'completed' && existing.status !== 'completed') {
    const today = new Date().toISOString().slice(0, 10);
    db.prepare('INSERT INTO study_logs (user_id, log_date, minutes, task_title) VALUES (?, ?, ?, ?)').run(
      userId,
      today,
      Number(existing.estimated_minutes || 30),
      String(existing.title)
    );
  }

  res.json({ roadmap: getActiveRoadmapForUser(userId) });
});

apiRouter.patch('/roadmap/schedule', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const dailyMinutes = Math.max(10, Math.min(480, Number(req.body?.dailyMinutes || 30)));
  db.prepare("UPDATE roadmaps SET daily_minutes = ?, updated_at = datetime('now') WHERE user_id = ? AND is_active = 1").run(
    dailyMinutes,
    userId
  );
  db.prepare("UPDATE student_profiles SET daily_study_minutes = ?, updated_at = datetime('now') WHERE user_id = ?").run(
    dailyMinutes,
    userId
  );
  res.json({ roadmap: getActiveRoadmapForUser(userId), dailyMinutes });
});

function getSkillsForUser(userId: number) {
  const rows = db
    .prepare('SELECT * FROM student_skills WHERE user_id = ? ORDER BY id ASC')
    .all(userId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    userId: Number(r.user_id),
    skillName: String(r.skill_name),
    category: String(r.category),
    status: String(r.status) as SkillStatus,
    evidenceUrl: String(r.evidence_url || ''),
    whyItMatters: String(r.why_it_matters || ''),
    targetRole: String(r.target_role || ''),
    updatedAt: String(r.updated_at),
  }));
}

// ---------- SKILL GAP ANALYSER ----------
apiRouter.get('/skills', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    skills: getSkillsForUser(req.authUser!.id),
  });
});

apiRouter.post('/skills', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const { skillName, category, status, evidenceUrl, whyItMatters, targetRole } = req.body ?? {};
  const cleanName = typeof skillName === 'string' ? skillName.trim() : '';
  if (!cleanName) {
    res.status(400).json({ error: 'Skill name is required.' });
    return;
  }
  const allowed: SkillStatus[] = ['not_started', 'learning', 'practised', 'demonstrated'];
  const validStatus: SkillStatus = allowed.includes(status) ? status : 'learning';
  const urlCheck = validateOptionalHttpUrl(evidenceUrl);
  if (urlCheck.ok === false) {
    res.status(400).json({ error: urlCheck.error });
    return;
  }
  db.prepare(`
    INSERT INTO student_skills (user_id, skill_name, category, status, evidence_url, why_it_matters, target_role, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, skill_name) DO UPDATE SET
      status = excluded.status,
      evidence_url = excluded.evidence_url,
      why_it_matters = COALESCE(NULLIF(excluded.why_it_matters, ''), student_skills.why_it_matters),
      updated_at = datetime('now')
  `).run(
    userId,
    cleanName,
    String(category || 'Technical'),
    validStatus,
    urlCheck.value,
    String(whyItMatters || ''),
    String(targetRole || '')
  );
  res.status(201).json({ ok: true });
});

apiRouter.patch('/skills/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const id = Number(req.params.id);
  const { status, evidenceUrl } = req.body ?? {};
  const existing = db.prepare('SELECT * FROM student_skills WHERE id = ? AND user_id = ?').get(id, userId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Skill not found.' });
    return;
  }
  const allowed: SkillStatus[] = ['not_started', 'learning', 'practised', 'demonstrated'];
  const nextStatus = allowed.includes(status) ? status : (existing.status as SkillStatus);
  let nextEvidence = String(existing.evidence_url || '');
  if (evidenceUrl !== undefined) {
    const urlCheck = validateOptionalHttpUrl(evidenceUrl);
    if (!urlCheck.ok) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }
    nextEvidence = urlCheck.value;
  }
  db.prepare("UPDATE student_skills SET status = ?, evidence_url = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?")
    .run(nextStatus, nextEvidence, id, userId);
  res.json({ ok: true });
});

apiRouter.post('/skills/analyze', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const profile = getProfileRow(userId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  const careerGoal =
    (typeof req.body?.careerGoal === 'string' && req.body.careerGoal.trim()) ||
    profile.longTermGoal ||
    'Software Developer';
  const existingRows = db
    .prepare('SELECT skill_name, status FROM student_skills WHERE user_id = ?')
    .all(userId) as Array<{ skill_name: string; status: string }>;

  try {
    const analyzed = await analyzeSkillGapWithAi(
      profile,
      careerGoal,
      existingRows.map((r) => ({ skillName: r.skill_name, status: r.status }))
    );
    const upsert = db.prepare(`
      INSERT INTO student_skills (user_id, skill_name, category, status, why_it_matters, target_role, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id, skill_name) DO UPDATE SET
        why_it_matters = excluded.why_it_matters,
        target_role = excluded.target_role,
        updated_at = datetime('now')
    `);
    const allowed: SkillStatus[] = ['not_started', 'learning', 'practised', 'demonstrated'];
    for (const s of analyzed) {
      const status = allowed.includes(s.suggestedStatus) ? s.suggestedStatus : 'not_started';
      upsert.run(userId, s.skillName, s.category, status, s.whyItMatters, careerGoal);
    }
    const rows = db.prepare('SELECT * FROM student_skills WHERE user_id = ? ORDER BY id ASC').all(userId) as Array<
      Record<string, unknown>
    >;
    res.json({
      skills: rows.map((r) => ({
        id: Number(r.id),
        userId: Number(r.user_id),
        skillName: String(r.skill_name),
        category: String(r.category),
        status: String(r.status) as SkillStatus,
        evidenceUrl: String(r.evidence_url || ''),
        whyItMatters: String(r.why_it_matters || ''),
        targetRole: String(r.target_role || ''),
        updatedAt: String(r.updated_at),
      })),
    });
  } catch (err) {
    res.status(err instanceof AiServiceError ? err.status : 502).json({
      error: err instanceof Error ? err.message : 'Skill gap analysis failed.',
    });
  }
});

function getProjectsForUser(userId: number) {
  const rows = db.prepare('SELECT * FROM projects ORDER BY id ASC').all() as Array<Record<string, unknown>>;
  const userRows = db
    .prepare('SELECT * FROM student_projects WHERE user_id = ?')
    .all(userId) as Array<Record<string, unknown>>;
  const byProjectId = new Map(userRows.map((u) => [Number(u.project_id), u]));

  return rows.map((p) => {
    const sp = byProjectId.get(Number(p.id));
    return {
      id: Number(p.id),
      title: String(p.title),
      problemStatement: String(p.problem_statement),
      description: String(p.description),
      whyUseful: String(p.why_useful),
      prerequisites: parseJsonArray(p.prerequisites_json as string),
      technologies: parseJsonArray(p.technologies_json as string),
      difficulty: String(p.difficulty) as 'Beginner' | 'Intermediate' | 'Advanced',
      estimatedHours: Number(p.estimated_hours),
      milestones: parseJsonArray(p.milestones_json as string),
      deliverables: parseJsonArray(p.deliverables_json as string),
      testingTips: String(p.testing_tips),
      githubGuidance: String(p.github_guidance),
      extensions: parseJsonArray(p.extensions_json as string),
      targetCareer: String(p.target_career),
      isDemo: Boolean(p.is_demo),
      studentStatus: sp ? (String(sp.status) as 'saved' | 'in_progress' | 'completed') : null,
      completedMilestones: sp ? parseJsonNumberArray(sp.completed_milestones_json as string) : [],
      repoUrl: sp ? String(sp.repo_url || '') : '',
      notes: sp ? String(sp.notes || '') : '',
    };
  });
}

// ---------- PROJECTS ----------
apiRouter.get('/projects', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    projects: getProjectsForUser(req.authUser!.id),
  });
});

apiRouter.post('/projects/:projectId/track', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const projectId = Number(req.params.projectId);
  const { status, completedMilestones, repoUrl, notes } = req.body ?? {};
  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId);
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  if (status === null) {
    db.prepare('DELETE FROM student_projects WHERE user_id = ? AND project_id = ?').run(userId, projectId);
    res.json({ ok: true });
    return;
  }

  const allowed = ['saved', 'in_progress', 'completed'];
  const nextStatus = allowed.includes(status) ? status : 'saved';
  const milestonesJson = JSON.stringify(
    Array.isArray(completedMilestones) ? completedMilestones.map(Number) : []
  );

  const repoCheck = validateOptionalHttpUrl(repoUrl);
  if (repoCheck.ok === false) {
    res.status(400).json({ error: repoCheck.error });
    return;
  }

  db.prepare(`
    INSERT INTO student_projects (user_id, project_id, status, completed_milestones_json, repo_url, notes, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, project_id) DO UPDATE SET
      status = excluded.status,
      completed_milestones_json = excluded.completed_milestones_json,
      repo_url = excluded.repo_url,
      notes = excluded.notes,
      updated_at = datetime('now')
  `).run(userId, projectId, nextStatus, milestonesJson, repoCheck.value, String(notes || ''));

  res.json({ ok: true });
});

function getResourcesForUser(userId: number) {
  const rows = db
    .prepare('SELECT * FROM learning_resources WHERE is_outdated = 0 ORDER BY id ASC')
    .all() as Array<Record<string, unknown>>;
  const saved = db
    .prepare('SELECT resource_id, completed FROM saved_resources WHERE user_id = ?')
    .all(userId) as Array<{ resource_id: number; completed: number }>;
  const savedMap = new Map(saved.map((s) => [s.resource_id, Boolean(s.completed)]));

  return rows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    provider: String(r.provider),
    resourceType: String(r.resource_type),
    skillsCovered: parseJsonArray(r.skills_covered_json as string),
    level: String(r.level),
    durationText: String(r.duration_text),
    priceText: String(r.price_text),
    isFreeContent: Boolean(r.is_free_content),
    hasCertificate: Boolean(r.has_certificate),
    certificateFree: r.certificate_free === null ? null : Boolean(r.certificate_free),
    language: String(r.language),
    officialUrl: String(r.official_url),
    lastChecked: String(r.last_checked),
    targetCareer: String(r.target_career),
    isFlagged: Boolean(r.is_flagged),
    isOutdated: Boolean(r.is_outdated),
    isDemo: Boolean(r.is_demo),
    isSaved: savedMap.has(Number(r.id)),
    isCompleted: savedMap.get(Number(r.id)) ?? false,
  }));
}

// ---------- LEARNING RESOURCES ----------
apiRouter.get('/resources', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    resources: getResourcesForUser(req.authUser!.id),
  });
});

apiRouter.post('/resources/:id/save', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const resourceId = Number(req.params.id);
  const { saved, completed } = req.body ?? {};
  if (saved === false) {
    db.prepare('DELETE FROM saved_resources WHERE user_id = ? AND resource_id = ?').run(userId, resourceId);
    res.json({ ok: true });
    return;
  }
  db.prepare(`
    INSERT INTO saved_resources (user_id, resource_id, completed)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, resource_id) DO UPDATE SET completed = excluded.completed
  `).run(userId, resourceId, completed ? 1 : 0);
  res.json({ ok: true });
});

function getHackathonsForUser(userId: number) {
  const rows = db
    .prepare('SELECT * FROM hackathons WHERE is_outdated = 0 ORDER BY registration_deadline ASC')
    .all() as Array<Record<string, unknown>>;
  const saved = db
    .prepare('SELECT * FROM saved_hackathons WHERE user_id = ?')
    .all(userId) as Array<Record<string, unknown>>;
  const savedMap = new Map(saved.map((s) => [Number(s.hackathon_id), s]));

  return rows.map((h) => {
    const sh = savedMap.get(Number(h.id));
    return {
      id: Number(h.id),
      name: String(h.name),
      organizer: String(h.organizer),
      description: String(h.description),
      eligibility: String(h.eligibility),
      requiredSkills: parseJsonArray(h.required_skills_json as string),
      registrationDeadline: String(h.registration_deadline),
      eventDate: String(h.event_date),
      format: String(h.format) as 'Online' | 'Offline' | 'Hybrid',
      location: String(h.location),
      officialUrl: String(h.official_url),
      lastVerified: String(h.last_verified),
      isDemo: Boolean(h.is_demo),
      isOutdated: Boolean(h.is_outdated),
      savedStatus: sh ? (String(sh.status) as 'saved' | 'preparing' | 'participated' | 'completed') : null,
      outcomeNotes: sh ? String(sh.outcome_notes || '') : '',
      reminderEnabled: sh ? Boolean(sh.reminder_enabled) : false,
    };
  });
}

// ---------- HACKATHONS ----------
apiRouter.get('/hackathons', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    hackathons: getHackathonsForUser(req.authUser!.id),
  });
});

apiRouter.post('/hackathons/:id/save', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const hackathonId = Number(req.params.id);
  const { status, outcomeNotes, reminderEnabled } = req.body ?? {};
  if (status === null) {
    db.prepare('DELETE FROM saved_hackathons WHERE user_id = ? AND hackathon_id = ?').run(userId, hackathonId);
    res.json({ ok: true });
    return;
  }
  const allowed = ['saved', 'preparing', 'participated', 'completed'];
  const validStatus = allowed.includes(status) ? status : 'saved';
  db.prepare(`
    INSERT INTO saved_hackathons (user_id, hackathon_id, status, outcome_notes, reminder_enabled)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, hackathon_id) DO UPDATE SET
      status = excluded.status,
      outcome_notes = excluded.outcome_notes,
      reminder_enabled = excluded.reminder_enabled
  `).run(userId, hackathonId, validStatus, String(outcomeNotes || ''), reminderEnabled ? 1 : 0);
  res.json({ ok: true });
});

function getOpportunitiesForUser(userId: number) {
  const profile = getProfileRow(userId);
  const knownLower = new Set((profile?.knownSkills || []).map((s) => s.toLowerCase()));

  const rows = db
    .prepare('SELECT * FROM opportunities WHERE is_outdated = 0 ORDER BY id ASC')
    .all() as Array<Record<string, unknown>>;
  const apps = db
    .prepare('SELECT * FROM applications WHERE user_id = ?')
    .all(userId) as Array<Record<string, unknown>>;
  const appMap = new Map(apps.map((a) => [Number(a.opportunity_id), a]));

  return rows.map((o) => {
    const reqSkills = parseJsonArray(o.required_skills_json as string);
    const matched = reqSkills.filter((sk) =>
      Array.from(knownLower).some((k) => k.includes(sk.toLowerCase()) || sk.toLowerCase().includes(k))
    );
    const app = appMap.get(Number(o.id));
    return {
      id: Number(o.id),
      company: String(o.company),
      roleTitle: String(o.role_title),
      description: String(o.description),
      requiredSkills: reqSkills,
      preferredSkills: parseJsonArray(o.preferred_skills_json as string),
      educationReq: String(o.education_req),
      experienceReq: String(o.experience_req),
      compensationStatus: String(o.compensation_status) as 'Paid' | 'Unpaid' | 'Not disclosed',
      compensationText: String(o.compensation_text),
      location: String(o.location),
      workMode: String(o.work_mode) as 'Remote' | 'Hybrid' | 'Onsite',
      deadline: String(o.deadline),
      officialUrl: String(o.official_url),
      sourceName: String(o.source_name),
      isThirdParty: Boolean(o.is_third_party),
      lastVerified: String(o.last_verified),
      targetCareer: String(o.target_career),
      isDemo: Boolean(o.is_demo),
      isOutdated: Boolean(o.is_outdated),
      applicationStatus: app ? (String(app.status) as ApplicationStatus) : null,
      applicationNotes: app ? String(app.notes || '') : '',
      appliedDate: app ? String(app.applied_date || '') : '',
      matchReason:
        matched.length > 0
          ? `Matches your skills: ${matched.join(', ')}`
          : `Aligns with ${String(o.target_career)} pathway — verify eligibility on official page`,
    };
  });
}

// ---------- OPPORTUNITIES & APPLICATION TRACKER ----------
apiRouter.get('/opportunities', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    opportunities: getOpportunitiesForUser(req.authUser!.id),
  });
});

apiRouter.post('/opportunities/:id/track', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const opportunityId = Number(req.params.id);
  const { status, notes, appliedDate } = req.body ?? {};
  if (status === null) {
    db.prepare('DELETE FROM applications WHERE user_id = ? AND opportunity_id = ?').run(userId, opportunityId);
    res.json({ ok: true });
    return;
  }
  const allowed: ApplicationStatus[] = [
    'Interested',
    'To review',
    'Preparing',
    'Applied',
    'Interview',
    'Closed',
    'Not selected',
    'Offer received',
  ];
  const validStatus: ApplicationStatus = allowed.includes(status) ? status : 'Interested';
  db.prepare(`
    INSERT INTO applications (user_id, opportunity_id, status, notes, applied_date, updated_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, opportunity_id) DO UPDATE SET
      status = excluded.status,
      notes = excluded.notes,
      applied_date = excluded.applied_date,
      updated_at = datetime('now')
  `).run(userId, opportunityId, validStatus, String(notes || ''), String(appliedDate || ''));
  res.json({ ok: true });
});

// ---------- AI CAREER MENTOR ----------
apiRouter.get('/mentor/conversations', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const convs = db
    .prepare('SELECT * FROM ai_conversations WHERE user_id = ? ORDER BY updated_at DESC, id DESC')
    .all(userId) as Array<Record<string, unknown>>;
  res.json({
    conversations: convs.map((c) => ({
      id: Number(c.id),
      userId: Number(c.user_id),
      title: String(c.title),
      createdAt: String(c.created_at),
      updatedAt: String(c.updated_at),
    })),
  });
});

apiRouter.post('/mentor/conversations', requireAuth, (req: AuthenticatedRequest, res) => {
  const title = typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim() : 'New Career Topic';
  const ins = db
    .prepare('INSERT INTO ai_conversations (user_id, title) VALUES (?, ?)')
    .run(req.authUser!.id, title);
  res.status(201).json({
    conversation: {
      id: Number(ins.lastInsertRowid),
      userId: req.authUser!.id,
      title,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  });
});

apiRouter.get('/mentor/conversations/:id/messages', requireAuth, (req: AuthenticatedRequest, res) => {
  const convId = Number(req.params.id);
  const rows = db
    .prepare('SELECT * FROM ai_messages WHERE conversation_id = ? AND user_id = ? ORDER BY id ASC')
    .all(convId, req.authUser!.id) as Array<Record<string, unknown>>;
  res.json({
    messages: rows.map((m) => ({
      id: Number(m.id),
      conversationId: Number(m.conversation_id),
      userId: Number(m.user_id),
      role: String(m.role) as 'user' | 'assistant',
      content: String(m.content),
      createdAt: String(m.created_at),
    })),
  });
});

apiRouter.post('/mentor/chat', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  let conversationId = Number(req.body?.conversationId || 0);
  if (!message) {
    res.status(400).json({ error: 'Please type a message for your AI mentor.' });
    return;
  }

  if (!conversationId) {
    const ins = db
      .prepare('INSERT INTO ai_conversations (user_id, title) VALUES (?, ?)')
      .run(userId, message.slice(0, 52));
    conversationId = Number(ins.lastInsertRowid);
  } else {
    const owns = db
      .prepare('SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?')
      .get(conversationId, userId);
    if (!owns) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
  }

  const profile = getProfileRow(userId);
  const roadmap = getActiveRoadmapForUser(userId);
  const skills = db
    .prepare('SELECT skill_name, status FROM student_skills WHERE user_id = ?')
    .all(userId) as Array<{ skill_name: string; status: string }>;
  const historyRows = db
    .prepare('SELECT role, content FROM ai_messages WHERE conversation_id = ? AND user_id = ? ORDER BY id ASC')
    .all(conversationId, userId) as Array<{ role: 'user' | 'assistant'; content: string }>;

  const studentContext = {
    name: req.authUser!.fullName,
    educationStage: profile?.educationLevel,
    streamOrMajor: profile?.streamOrMajor,
    currentYear: profile?.currentYear,
    knownSkills: profile?.knownSkills,
    dailyStudyMinutes: profile?.dailyStudyMinutes,
    budgetInr: profile?.monthlyBudgetInr,
    careerGoal: roadmap?.careerGoal || profile?.longTermGoal,
    roadmapTasks: roadmap?.tasks.map((t) => ({
      phase: t.phaseTitle,
      title: t.title,
      status: t.status,
      estimatedMinutes: t.estimatedMinutes,
    })),
    trackedSkills: skills,
  };

  try {
    const reply = await askCareerMentorWithAi(studentContext, historyRows, message);
    db.prepare('INSERT INTO ai_messages (conversation_id, user_id, role, content) VALUES (?, ?, ?, ?)').run(
      conversationId,
      userId,
      'user',
      message
    );
    db.prepare('INSERT INTO ai_messages (conversation_id, user_id, role, content) VALUES (?, ?, ?, ?)').run(
      conversationId,
      userId,
      'assistant',
      reply
    );
    db.prepare("UPDATE ai_conversations SET updated_at = datetime('now') WHERE id = ? AND user_id = ?").run(
      conversationId,
      userId
    );
    res.json({ conversationId, reply });
  } catch (err) {
    res.status(err instanceof AiServiceError ? err.status : 502).json({
      error: err instanceof Error ? err.message : 'AI Mentor is unavailable right now.',
    });
  }
});

function getDashboardDataForUser(userId: number) {
  const profile = getProfileRow(userId);
  const roadmap = getActiveRoadmapForUser(userId);
  const skills = db
    .prepare('SELECT * FROM student_skills WHERE user_id = ?')
    .all(userId) as Array<Record<string, unknown>>;
  const projects = db
    .prepare('SELECT status FROM student_projects WHERE user_id = ?')
    .all(userId) as Array<{ status: string }>;
  const completedResources = (
    db
      .prepare('SELECT COUNT(*) AS count FROM saved_resources WHERE user_id = ? AND completed = 1')
      .get(userId) as { count: number }
  ).count;
  const logs = db
    .prepare('SELECT * FROM study_logs WHERE user_id = ? ORDER BY log_date DESC LIMIT 14')
    .all(userId) as Array<Record<string, unknown>>;

  return {
    profile,
    roadmap,
    skillsCount: skills.length,
    acquiredSkillsCount: skills.filter((s) => s.status === 'demonstrated' || s.status === 'practised').length,
    completedProjectsCount: projects.filter((p) => p.status === 'completed').length,
    totalTrackedProjectsCount: Math.max(projects.length, 5),
    completedCoursesCount: completedResources,
    studyLogs: logs.map((l) => ({
      id: Number(l.id),
      userId: Number(l.user_id),
      logDate: String(l.log_date),
      minutes: Number(l.minutes),
      taskTitle: String(l.task_title || ''),
      createdAt: String(l.created_at),
    })),
  };
}

function getNotificationsDataForUser(userId: number) {
  const items = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC')
    .all(userId) as Array<Record<string, unknown>>;
  const prefs = db
    .prepare('SELECT * FROM notification_preferences WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | undefined;

  return {
    notifications: items.map((n) => ({
      id: Number(n.id),
      userId: Number(n.user_id),
      title: String(n.title),
      body: String(n.body),
      category: String(n.category),
      isRead: Boolean(n.is_read),
      createdAt: String(n.created_at),
    })),
    preferences: prefs
      ? {
          userId,
          dailyReminders: Boolean(prefs.daily_reminders),
          deadlineAlerts: Boolean(prefs.deadline_alerts),
          weeklyDigest: Boolean(prefs.weekly_digest),
          quietStart: String(prefs.quiet_start),
          quietEnd: String(prefs.quiet_end),
        }
      : {
          userId,
          dailyReminders: true,
          deadlineAlerts: true,
          weeklyDigest: true,
          quietStart: '22:00',
          quietEnd: '07:00',
        },
  };
}

// ---------- CONSOLIDATED WORKSPACE ----------
apiRouter.get('/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  res.json({
    ...getDashboardDataForUser(userId),
    directions: getCareerDirectionsForUser(userId),
    skills: getSkillsForUser(userId),
    projects: getProjectsForUser(userId),
    resources: getResourcesForUser(userId),
    hackathons: getHackathonsForUser(userId),
    opportunities: getOpportunitiesForUser(userId),
    ...getNotificationsDataForUser(userId),
  });
});

// ---------- DASHBOARD SUMMARY & STUDY LOGS ----------
apiRouter.get('/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json(getDashboardDataForUser(req.authUser!.id));
});

// ---------- NOTIFICATIONS & PRIVACY SETTINGS ----------
apiRouter.get('/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json(getNotificationsDataForUser(req.authUser!.id));
});

apiRouter.patch('/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    Number(req.params.id),
    req.authUser!.id
  );
  res.json({ ok: true });
});

apiRouter.put('/notifications/preferences', requireAuth, (req: AuthenticatedRequest, res) => {
  const p = req.body ?? {};
  db.prepare(`
    INSERT INTO notification_preferences (user_id, daily_reminders, deadline_alerts, weekly_digest, quiet_start, quiet_end)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      daily_reminders = excluded.daily_reminders,
      deadline_alerts = excluded.deadline_alerts,
      weekly_digest = excluded.weekly_digest,
      quiet_start = excluded.quiet_start,
      quiet_end = excluded.quiet_end
  `).run(
    req.authUser!.id,
    p.dailyReminders ? 1 : 0,
    p.deadlineAlerts ? 1 : 0,
    p.weeklyDigest ? 1 : 0,
    String(p.quietStart || '22:00'),
    String(p.quietEnd || '07:00')
  );
  res.json({ ok: true });
});

apiRouter.post('/reports', requireAuth, (req: AuthenticatedRequest, res) => {
  const { itemType, itemId, reason } = req.body ?? {};
  if (!itemType || !itemId || !String(reason || '').trim()) {
    res.status(400).json({ error: 'Please specify a reason for reporting this listing.' });
    return;
  }
  db.prepare('INSERT INTO content_reports (user_id, item_type, item_id, reason) VALUES (?, ?, ?, ?)').run(
    req.authUser!.id,
    String(itemType),
    Number(itemId),
    String(reason).trim()
  );
  res.status(201).json({ ok: true });
});

apiRouter.get('/account/export', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const profile = getProfileRow(userId);
  const roadmap = getActiveRoadmapForUser(userId);
  const skills = db.prepare('SELECT * FROM student_skills WHERE user_id = ?').all(userId);
  const applications = db.prepare('SELECT * FROM applications WHERE user_id = ?').all(userId);
  res.json({
    exportedAt: new Date().toISOString(),
    user: req.authUser,
    profile,
    roadmap,
    skills,
    applications,
  });
});

apiRouter.delete('/account', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  if (req.authUser!.email === 'aarav.kulkarni@demo.edu') {
    res.status(400).json({ error: 'The shared demo student account cannot be deleted.' });
    return;
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

// ---------- ADMIN CONTENT MANAGEMENT ----------
apiRouter.get('/admin/overview', requireAdmin, (_req: AuthenticatedRequest, res) => {
  const totalStudents = (db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'student'").get() as { count: number }).count;
  const totalRoadmaps = (db.prepare('SELECT COUNT(*) AS count FROM roadmaps').get() as { count: number }).count;
  const completedTasks = (db.prepare("SELECT COUNT(*) AS count FROM roadmap_tasks WHERE status = 'completed'").get() as { count: number }).count;
  const resources = db.prepare('SELECT * FROM learning_resources ORDER BY id DESC').all();
  const opportunities = db.prepare('SELECT * FROM opportunities ORDER BY id DESC').all();
  const hackathons = db.prepare('SELECT * FROM hackathons ORDER BY id DESC').all();
  const reports = db
    .prepare(
      `SELECT cr.*, u.email AS reporter_email
       FROM content_reports cr
       LEFT JOIN users u ON u.id = cr.user_id
       ORDER BY cr.id DESC`
    )
    .all();
  const auditLogs = db
    .prepare(
      `SELECT al.*, u.email AS admin_email
       FROM admin_audit_logs al
       LEFT JOIN users u ON u.id = al.admin_user_id
       ORDER BY al.id DESC LIMIT 30`
    )
    .all();

  res.json({
    stats: { totalStudents, totalRoadmaps, completedTasks },
    resources,
    opportunities,
    hackathons,
    reports,
    auditLogs,
  });
});

apiRouter.post('/admin/toggle-outdated', requireAdmin, (req: AuthenticatedRequest, res) => {
  const { itemType, itemId, isOutdated } = req.body ?? {};
  const flag = isOutdated ? 1 : 0;
  const id = Number(itemId);
  if (itemType === 'resource') {
    db.prepare('UPDATE learning_resources SET is_outdated = ? WHERE id = ?').run(flag, id);
  } else if (itemType === 'opportunity') {
    db.prepare('UPDATE opportunities SET is_outdated = ? WHERE id = ?').run(flag, id);
  } else if (itemType === 'hackathon') {
    db.prepare('UPDATE hackathons SET is_outdated = ? WHERE id = ?').run(flag, id);
  } else {
    res.status(400).json({ error: 'Unknown item type.' });
    return;
  }
  db.prepare('INSERT INTO admin_audit_logs (admin_user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)')
    .run(req.authUser!.id, flag ? 'MARK_OUTDATED' : 'RESTORE_ACTIVE', String(itemType), id, '');
  res.json({ ok: true });
});

apiRouter.post('/admin/reports/:id/resolve', requireAdmin, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status === 'dismissed' ? 'dismissed' : 'resolved';
  db.prepare('UPDATE content_reports SET status = ? WHERE id = ?').run(status, id);
  db.prepare('INSERT INTO admin_audit_logs (admin_user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)')
    .run(req.authUser!.id, `REPORT_${status.toUpperCase()}`, 'content_report', id, '');
  res.json({ ok: true });
});

apiRouter.post('/admin/resources', requireAdmin, (req: AuthenticatedRequest, res) => {
  const { title, provider, resourceType, level, priceText, officialUrl, targetCareer } = req.body ?? {};
  if (!title || !provider || !officialUrl) {
    res.status(400).json({ error: 'Title, provider, and official URL are required.' });
    return;
  }
  const urlCheck = validateOptionalHttpUrl(officialUrl);
  if (urlCheck.ok === false || !urlCheck.value) {
    res.status(400).json({ error: urlCheck.ok === false ? urlCheck.error : 'Official URL must be a valid http:// or https:// URL.' });
    return;
  }
  const ins = db.prepare(`
    INSERT INTO learning_resources (
      title, provider, resource_type, skills_covered_json, level, duration_text,
      price_text, is_free_content, has_certificate, certificate_free, language,
      official_url, last_checked, target_career, is_demo
    ) VALUES (?, ?, ?, '[]', ?, 'Self-paced', ?, ?, 0, NULL, 'English', ?, date('now'), ?, 0)
  `).run(
    String(title),
    String(provider),
    String(resourceType || 'Course'),
    String(level || 'Beginner'),
    String(priceText || 'See official page'),
    String(priceText || '').toLowerCase().includes('free') ? 1 : 0,
    urlCheck.value,
    String(targetCareer || 'General')
  );
  db.prepare('INSERT INTO admin_audit_logs (admin_user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)')
    .run(req.authUser!.id, 'ADD_RESOURCE', 'resource', Number(ins.lastInsertRowid), String(title));
  res.status(201).json({ ok: true });
});
