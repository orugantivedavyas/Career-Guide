import { GoogleGenAI, Type } from '@google/genai';

export class AiServiceError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();

  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'YOUR_GEMINI_API_KEY') {
    console.warn('Career Guide AI disabled: GEMINI_API_KEY environment variable is not configured.');
    throw new AiServiceError(
      'AI generation is currently unavailable because the server AI service is not configured yet. Please explore Stream Guidance, Courses, Projects, and Internships in the meantime.',
      503
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes('429') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('503') ||
    message.includes('UNAVAILABLE')
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries && isTransientError(err)) {
        const delayMs = 400 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

function handleAiError(err: unknown): never {
  if (err instanceof AiServiceError) {
    throw err;
  }
  const message = err instanceof Error ? err.message : String(err);
  console.error('Career Guide Gemini API error:', message);
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
    throw new AiServiceError(
      'AI generation is temporarily unavailable due to a server credential issue. Please try again later.',
      503
    );
  }
  if (message.includes('NOT_FOUND') || message.includes('404')) {
    throw new AiServiceError(
      'AI generation model is temporarily unavailable. Please try again later.',
      502
    );
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    throw new AiServiceError('AI service is busy right now. Please wait a moment and try again.', 429);
  }
  throw new AiServiceError('AI request could not be completed right now. Please try again.', 502);
}

const BASE_SAFETY_SYSTEM = `You are Career Guide, a practical, honest, age-appropriate personal AI career companion for students (especially in the Indian education context: Class 10/11/12 CBSE/ICSE/State boards, Diploma, and Undergraduate students, while remaining adaptable).
Rules:
- Never guarantee college admission, internship selection, salary, or job placement.
- Never invent company openings, deadlines, prices, ratings, or external URLs.
- Clearly distinguish estimates and general suggestions from verified facts.
- Prefer free and low-cost reputable learning resources when budget is tight.
- Adapt recommendations to the student's actual education stage, existing skills, and daily study time.
- Explain why a recommendation fits instead of giving unexplained scores.`;

export interface ProfileSummaryResult {
  profileSummary: string;
  unknowns: string[];
}

export async function interpretStudentProfile(profile: Record<string, unknown>): Promise<ProfileSummaryResult> {
  const ai = getAiClient();
  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Summarize this student's profile clearly in 2-3 supportive sentences and list 2-4 important unknowns or requirements they should verify.\n\nStudent Profile:\n${JSON.stringify(profile)}`,
        config: {
          systemInstruction: BASE_SAFETY_SYSTEM,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              profileSummary: { type: Type.STRING },
              unknowns: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['profileSummary', 'unknowns'],
          },
        },
      })
    );
    const parsed = JSON.parse((response.text ?? '{}').trim()) as ProfileSummaryResult;
    return {
      profileSummary: parsed.profileSummary || 'Profile saved.',
      unknowns: Array.isArray(parsed.unknowns) ? parsed.unknowns.slice(0, 5) : [],
    };
  } catch (err) {
    handleAiError(err);
  }
}

export interface GeneratedCareerDirection {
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
}

export async function generateCareerDirections(
  profile: Record<string, unknown>
): Promise<GeneratedCareerDirection[]> {
  const ai = getAiClient();
  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this student profile and recommend 4 distinct, realistic career directions (do not force one path or treat anything as a scientific diagnosis). Include adjacent options, honest trade-offs, and low-risk weekend experiments.\n\nProfile:\n${JSON.stringify(profile)}`,
        config: {
          systemInstruction: BASE_SAFETY_SYSTEM,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                shortDescription: { type: Type.STRING },
                fitReason: { type: Type.STRING },
                requiredEducation: { type: Type.STRING },
                coreSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                entryRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
                sampleProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                studyRoutes: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimatedEffort: { type: Type.STRING },
                challengesTradeoffs: { type: Type.STRING },
                uncertaintiesToVerify: { type: Type.STRING },
                adjacentOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
                lowRiskExperiments: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'title',
                'shortDescription',
                'fitReason',
                'requiredEducation',
                'coreSkills',
                'entryRoles',
                'sampleProjects',
                'studyRoutes',
                'estimatedEffort',
                'challengesTradeoffs',
                'uncertaintiesToVerify',
                'adjacentOptions',
                'lowRiskExperiments',
              ],
            },
          },
        },
      })
    );
    const parsed = JSON.parse((response.text ?? '[]').trim()) as GeneratedCareerDirection[];
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch (err) {
    handleAiError(err);
  }
}

export interface CareerComparisonResult {
  careerTitle: string;
  educationRequirements: string;
  coreSkills: string[];
  learningTimeAndCost: string;
  beginnerProjects: string[];
  entryLevelRoles: string[];
  workCharacteristics: string;
  questionsToInvestigate: string[];
}

export async function compareCareersWithAi(
  profile: Record<string, unknown>,
  careerTitles: string[]
): Promise<CareerComparisonResult[]> {
  const ai = getAiClient();
  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Compare these career paths side-by-side for this student using consistent, honest criteria. Clearly mark time/effort as estimates.\n\nCareers to compare: ${careerTitles.join(', ')}\n\nStudent Profile:\n${JSON.stringify(profile)}`,
        config: {
          systemInstruction: BASE_SAFETY_SYSTEM,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                careerTitle: { type: Type.STRING },
                educationRequirements: { type: Type.STRING },
                coreSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                learningTimeAndCost: { type: Type.STRING },
                beginnerProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                entryLevelRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
                workCharacteristics: { type: Type.STRING },
                questionsToInvestigate: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'careerTitle',
                'educationRequirements',
                'coreSkills',
                'learningTimeAndCost',
                'beginnerProjects',
                'entryLevelRoles',
                'workCharacteristics',
                'questionsToInvestigate',
              ],
            },
          },
        },
      })
    );
    const parsed = JSON.parse((response.text ?? '[]').trim()) as CareerComparisonResult[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    handleAiError(err);
  }
}

export interface GeneratedRoadmap {
  startingPoint: string;
  assumptions: string[];
  tasks: Array<{
    phaseNumber: number;
    phaseTitle: string;
    title: string;
    description: string;
    estimatedMinutes: number;
    prerequisites: string[];
    completionCriteria: string;
    resourceTitle: string;
    resourceUrl: string;
  }>;
}

export async function generateRoadmapWithAi(
  profile: Record<string, unknown>,
  careerGoal: string,
  completedTaskTitles: string[]
): Promise<GeneratedRoadmap> {
  const ai = getAiClient();
  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a realistic staged roadmap of 10-12 tasks across 5 phases for the goal "${careerGoal}".
Respect the student's existing skills (do not repeat topics they already know deeply), daily study time, and budget.
Only include well-known official documentation URLs (e.g. mooc.fi, sqlbolt.com, spring.io, developer.mozilla.org, git-scm.com, python.org, kaggle.com) or leave resourceUrl empty if unsure — never invent URLs.
Already completed tasks to preserve/build upon: ${JSON.stringify(completedTaskTitles)}
Student Profile: ${JSON.stringify(profile)}`,
        config: {
          systemInstruction: BASE_SAFETY_SYSTEM,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              startingPoint: { type: Type.STRING },
              assumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phaseNumber: { type: Type.INTEGER },
                    phaseTitle: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    estimatedMinutes: { type: Type.INTEGER },
                    prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
                    completionCriteria: { type: Type.STRING },
                    resourceTitle: { type: Type.STRING },
                    resourceUrl: { type: Type.STRING },
                  },
                  required: [
                    'phaseNumber',
                    'phaseTitle',
                    'title',
                    'description',
                    'estimatedMinutes',
                    'prerequisites',
                    'completionCriteria',
                    'resourceTitle',
                    'resourceUrl',
                  ],
                },
              },
            },
            required: ['startingPoint', 'assumptions', 'tasks'],
          },
        },
      })
    );
    const parsed = JSON.parse((response.text ?? '{}').trim()) as GeneratedRoadmap;
    return {
      startingPoint: parsed.startingPoint || `Starting pathway toward ${careerGoal}`,
      assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    };
  } catch (err) {
    handleAiError(err);
  }
}

export interface GeneratedSkillItem {
  skillName: string;
  category: string;
  suggestedStatus: 'not_started' | 'learning' | 'practised' | 'demonstrated';
  whyItMatters: string;
}

export async function analyzeSkillGapWithAi(
  profile: Record<string, unknown>,
  careerGoal: string,
  existingSkills: Array<{ skillName: string; status: string }>
): Promise<GeneratedSkillItem[]> {
  const ai = getAiClient();
  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze skill gaps for target career "${careerGoal}" in logical learning order (8 skills).
Do not claim self-reported skills are independently verified.
Existing tracked skills: ${JSON.stringify(existingSkills)}
Student Profile: ${JSON.stringify(profile)}`,
        config: {
          systemInstruction: BASE_SAFETY_SYSTEM,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skillName: { type: Type.STRING },
                category: { type: Type.STRING },
                suggestedStatus: { type: Type.STRING },
                whyItMatters: { type: Type.STRING },
              },
              required: ['skillName', 'category', 'suggestedStatus', 'whyItMatters'],
            },
          },
        },
      })
    );
    const parsed = JSON.parse((response.text ?? '[]').trim()) as GeneratedSkillItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    handleAiError(err);
  }
}

export async function askCareerMentorWithAi(
  studentContext: Record<string, unknown>,
  recentMessages: Array<{ role: 'user' | 'assistant'; content: string }>,
  userMessage: string
): Promise<string> {
  const ai = getAiClient();
  try {
    const historyBlock = recentMessages
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Student' : 'Mentor'}: ${m.content}`)
      .join('\n\n');

    const prompt = `Student Saved Context (use this directly — refer to actual roadmap tasks, skills, and daily minutes):
${JSON.stringify(studentContext, null, 2)}

Recent Conversation:
${historyBlock || '(New conversation)'}

Student's New Message:
${userMessage}

Respond clearly with specific, actionable steps grounded in the student's actual roadmap and constraints. Ask 1-2 short clarifying questions if crucial details are missing. Keep it practical, supportive, and free of generic motivational filler.`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: BASE_SAFETY_SYSTEM,
        },
      })
    );

    return (response.text ?? '').trim() || 'I could not generate a response right now. Please try again.';
  } catch (err) {
    handleAiError(err);
  }
}
