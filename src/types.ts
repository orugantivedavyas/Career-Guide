export type UserRole = 'student' | 'admin';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
}

export interface StudentProfile {
  userId: number;
  educationLevel: string;
  boardOrUniversity: string;
  streamOrMajor: string;
  currentYear: string;
  enjoyedSubjects: string;
  challengingSubjects: string;
  preferredLocation: string;
  willingToRelocate: boolean;
  interests: string[];
  careerCuriosity: string[];
  workStyle: string;
  preferredLanguages: string[];
  knownSkills: string[];
  toolsUsed: string[];
  completedProjectsText: string;
  completedCertsText: string;
  experienceText: string;
  shortTermGoal: string;
  longTermGoal: string;
  dailyStudyMinutes: number;
  monthlyBudgetInr: number;
  studyMode: 'online' | 'offline' | 'hybrid';
  eventLocationPref: string;
  profileSummary: string;
  unknowns: string[];
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface CareerDirection {
  id: number;
  userId: number;
  title: string;
  shortDescription: string;
  fitReason: string;
  requiredEducation: string;
  coreSkills: string[];
  entryRoles: string[];
  sampleProjects: string[];
  studyRoutes: string[];
  estimatedEffort: string;
  challengesTradeoffs: string;
  uncertaintiesToVerify: string;
  adjacentOptions: string[];
  lowRiskExperiments: string[];
  isSelected: boolean;
  createdAt: string;
}

export interface CareerComparisonItem {
  careerTitle: string;
  educationRequirements: string;
  coreSkills: string[];
  learningTimeAndCost: string;
  beginnerProjects: string[];
  entryLevelRoles: string[];
  workCharacteristics: string;
  questionsToInvestigate: string[];
}

export type TaskStatus = 'not_started' | 'in_progress' | 'blocked' | 'completed';

export interface RoadmapTask {
  id: number;
  roadmapId: number;
  userId: number;
  phaseNumber: number;
  phaseTitle: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  prerequisites: string[];
  completionCriteria: string;
  resourceTitle: string;
  resourceUrl: string;
  status: TaskStatus;
  notes: string;
  evidenceLink: string;
  sortOrder: number;
  updatedAt: string;
}

export interface Roadmap {
  id: number;
  userId: number;
  careerGoal: string;
  startingPoint: string;
  assumptions: string[];
  dailyMinutes: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  tasks: RoadmapTask[];
}

export type SkillStatus = 'not_started' | 'learning' | 'practised' | 'demonstrated';

export interface StudentSkill {
  id: number;
  userId: number;
  skillName: string;
  category: string;
  status: SkillStatus;
  evidenceUrl: string;
  whyItMatters: string;
  targetRole: string;
  updatedAt: string;
}

export interface ProjectItem {
  id: number;
  title: string;
  problemStatement: string;
  description: string;
  whyUseful: string;
  prerequisites: string[];
  technologies: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedHours: number;
  milestones: string[];
  deliverables: string[];
  testingTips: string;
  githubGuidance: string;
  extensions: string[];
  targetCareer: string;
  isDemo: boolean;
  studentStatus?: 'saved' | 'in_progress' | 'completed' | null;
  completedMilestones?: number[];
  repoUrl?: string;
  notes?: string;
}

export interface LearningResource {
  id: number;
  title: string;
  provider: string;
  resourceType: string;
  skillsCovered: string[];
  level: string;
  durationText: string;
  priceText: string;
  isFreeContent: boolean;
  hasCertificate: boolean;
  certificateFree: boolean | null;
  language: string;
  officialUrl: string;
  lastChecked: string;
  targetCareer: string;
  isFlagged: boolean;
  isOutdated: boolean;
  isDemo: boolean;
  isSaved?: boolean;
  isCompleted?: boolean;
}

export interface HackathonItem {
  id: number;
  name: string;
  organizer: string;
  description: string;
  eligibility: string;
  requiredSkills: string[];
  registrationDeadline: string;
  eventDate: string;
  format: 'Online' | 'Offline' | 'Hybrid';
  location: string;
  officialUrl: string;
  lastVerified: string;
  isDemo: boolean;
  isOutdated: boolean;
  savedStatus?: 'saved' | 'preparing' | 'participated' | 'completed' | null;
  outcomeNotes?: string;
  reminderEnabled?: boolean;
}

export type ApplicationStatus =
  | 'Interested'
  | 'To review'
  | 'Preparing'
  | 'Applied'
  | 'Interview'
  | 'Closed'
  | 'Not selected'
  | 'Offer received';

export interface OpportunityItem {
  id: number;
  company: string;
  roleTitle: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  educationReq: string;
  experienceReq: string;
  compensationStatus: 'Paid' | 'Unpaid' | 'Not disclosed';
  compensationText: string;
  location: string;
  workMode: 'Remote' | 'Hybrid' | 'Onsite';
  deadline: string;
  officialUrl: string;
  sourceName: string;
  isThirdParty: boolean;
  lastVerified: string;
  targetCareer: string;
  isDemo: boolean;
  isOutdated: boolean;
  applicationStatus?: ApplicationStatus | null;
  applicationNotes?: string;
  appliedDate?: string;
  matchReason?: string;
}

export interface AiConversation {
  id: number;
  userId: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiMessage {
  id: number;
  conversationId: number;
  userId: number;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  title: string;
  body: string;
  category: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  userId: number;
  dailyReminders: boolean;
  deadlineAlerts: boolean;
  weeklyDigest: boolean;
  quietStart: string;
  quietEnd: string;
}

export interface StudyLog {
  id: number;
  userId: number;
  logDate: string;
  minutes: number;
  taskTitle: string;
  createdAt: string;
}

export interface ContentReport {
  id: number;
  userId: number;
  reporterEmail?: string;
  itemType: string;
  itemId: number;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface AdminAuditLog {
  id: number;
  adminUserId: number;
  adminEmail?: string;
  action: string;
  targetType: string;
  targetId: number;
  details: string;
  createdAt: string;
}

export type PageId =
  | 'landing'
  | 'signup'
  | 'login'
  | 'dashboard'
  | 'onboarding'
  | 'profile'
  | 'discover'
  | 'compare'
  | 'streams'
  | 'roadmap'
  | 'skills'
  | 'projects'
  | 'courses'
  | 'hackathons'
  | 'internships'
  | 'saved'
  | 'applications'
  | 'mentor'
  | 'notifications'
  | 'settings'
  | 'admin';
