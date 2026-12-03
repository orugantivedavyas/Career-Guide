import { useState } from 'react';
import { Sparkles, CheckCircle2, ArrowRight, Scale, AlertCircle } from 'lucide-react';
import type {
  CareerComparisonItem,
  CareerDirection,
  PageId,
  StudentProfile,
} from '../types';
import { apiRequest } from '../lib/api';

interface DiscoveryProps {
  profile: StudentProfile | null;
  directions: CareerDirection[];
  onDirectionsUpdated: (dirs: CareerDirection[]) => void;
  onGoalSelectedAndRoadmapGenerated: () => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export function CareerDiscoveryPage({
  profile,
  directions,
  onDirectionsUpdated,
  onGoalSelectedAndRoadmapGenerated,
  onNavigate,
}: DiscoveryProps) {
  const [discovering, setDiscovering] = useState(false);
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function handleDiscover() {
    setDiscovering(true);
    setError('');
    try {
      const res = await apiRequest<{ directions: CareerDirection[] }>('/api/careers/discover', {
        method: 'POST',
      });
      onDirectionsUpdated(res.directions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Career discovery failed.');
    } finally {
      setDiscovering(false);
    }
  }

  async function handleSelectAndGenerateRoadmap(direction: CareerDirection) {
    setGeneratingFor(direction.title);
    setError('');
    try {
      await apiRequest('/api/careers/select', {
        method: 'POST',
        body: JSON.stringify({ careerId: direction.id }),
      });
      await apiRequest('/api/roadmap/generate', {
        method: 'POST',
        body: JSON.stringify({ careerGoal: direction.title }),
      });
      await onGoalSelectedAndRoadmapGenerated();
      onNavigate('roadmap');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build roadmap.');
    } finally {
      setGeneratingFor(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C4C6CF]">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1B1E]">AI Career Discovery</h1>
          <p className="text-sm text-[#44474E]">
            Personalized directions grounded in your education stage ({profile?.educationLevel || 'Student'}), interests, and constraints. Not a deterministic diagnosis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('compare')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#C4C6CF] bg-white text-sm font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] cursor-pointer"
          >
            <Scale className="w-4 h-4" aria-hidden="true" />
            <span>Compare Paths</span>
          </button>
          <button
            type="button"
            onClick={handleDiscover}
            disabled={discovering}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0369A1] hover:bg-[#0C4A6E] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{discovering ? 'Analyzing Profile...' : 'Generate Career Suggestions'}</span>
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      {directions.length === 0 ? (
        <div className="bg-white border border-[#C4C6CF] rounded-xl p-8 text-center flex flex-col items-center gap-3">
          <h2 className="text-lg font-semibold text-[#1B1B1E]">Ready to explore your options</h2>
          <p className="text-sm text-[#44474E] max-w-lg">
            Click &quot;Generate Career Suggestions&quot; to receive tailored career directions with required education, beginner projects, trade-offs, and low-risk weekend experiments.
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleDiscover}
              disabled={discovering}
              className="px-5 py-2.5 rounded-lg bg-[#0F294A] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              {discovering ? 'Analyzing Profile...' : 'Discover Directions Now'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('streams')}
              className="px-5 py-2.5 rounded-lg border border-[#C4C6CF] bg-white text-[#1B1B1E] hover:bg-[#F5F3F6] text-sm font-medium cursor-pointer"
            >
              Explore Stream &amp; Path Guidance
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {directions.map((dir) => (
            <article
              key={dir.id}
              className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-bold text-[#0F294A]">{dir.title}</h2>
                  {dir.isSelected && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] bg-[#D1FAE5] px-2.5 py-0.5 rounded shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Active Goal</span>
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#1B1B1E]">{dir.shortDescription}</p>

                <div className="p-3 rounded-lg bg-[#F5F3F6] text-xs text-[#44474E]">
                  <strong className="text-[#1B1B1E]">Why it may fit:</strong> {dir.fitReason}
                </div>

                <dl className="flex flex-col gap-2 text-xs text-[#44474E]">
                  <div>
                    <dt className="font-semibold text-[#1B1B1E]">Education &amp; Pathways:</dt>
                    <dd>{dir.requiredEducation} · {dir.studyRoutes.join(' / ')}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#1B1B1E]">Core Skills:</dt>
                    <dd>{dir.coreSkills.join(' · ')}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#1B1B1E]">Example Projects &amp; Entry Roles:</dt>
                    <dd>Projects: {dir.sampleProjects.join(', ')} | Roles: {dir.entryRoles.join(', ')}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#1B1B1E]">Estimated Effort (Estimate):</dt>
                    <dd>{dir.estimatedEffort}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#1B1B1E]">Trade-offs &amp; Uncertainties to Verify:</dt>
                    <dd>{dir.challengesTradeoffs} {dir.uncertaintiesToVerify}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#1B1B1E]">Low-Risk Ways to Test Interest:</dt>
                    <dd>{dir.lowRiskExperiments.join(' · ')}</dd>
                  </div>
                </dl>
              </div>

              <div className="pt-3 border-t border-[#E0E2EB] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#565F6E]">
                  Adjacent: {dir.adjacentOptions.slice(0, 2).join(', ')}
                </span>
                <button
                  type="button"
                  disabled={generatingFor !== null}
                  onClick={() => handleSelectAndGenerateRoadmap(dir)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#1E3A63] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {generatingFor === dir.title
                      ? 'Building Roadmap...'
                      : 'Choose Goal & Build Roadmap'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

interface CompareProps {
  directions: CareerDirection[];
}

export function CareerComparisonPage({ directions }: CompareProps) {
  const defaultOptions = [
    ...new Set([
      ...directions.map((d) => d.title),
      'Java Software Developer',
      'Data & AI Analyst',
      'Full-Stack Web Developer',
      'UI/UX Product Designer',
      'Chartered Accountancy & Finance',
    ]),
  ];

  const [selected, setSelected] = useState<string[]>(defaultOptions.slice(0, 2));
  const [comparison, setComparison] = useState<CareerComparisonItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function toggleCareer(title: string) {
    setSelected((prev) => {
      if (prev.includes(title)) return prev.filter((t) => t !== title);
      if (prev.length >= 3) return prev;
      return [...prev, title];
    });
  }

  async function handleCompare() {
    if (selected.length < 2) {
      setError('Please select 2 or 3 career paths to compare.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ comparison: CareerComparisonItem[] }>('/api/careers/compare', {
        method: 'POST',
        body: JSON.stringify({ careerTitles: selected }),
      });
      setComparison(res.comparison);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Career Path Comparison</h1>
        <p className="text-sm text-[#44474E]">
          Select up to 3 career options to compare education requirements, learning effort, starter projects, and work characteristics side by side.
        </p>
      </header>

      <div className="bg-white border border-[#C4C6CF] rounded-xl p-5 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {defaultOptions.map((opt) => {
            const active = selected.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggleCareer(opt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white'
                    : 'bg-[#F5F3F6] text-[#1B1B1E] hover:bg-[#E9E7EB]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-[#44474E] tabular-nums">
            Selected: {selected.length} / 3
          </span>
          <button
            type="button"
            disabled={loading || selected.length < 2}
            onClick={handleCompare}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0369A1] text-white text-sm font-medium hover:bg-[#0C4A6E] cursor-pointer disabled:opacity-50"
          >
            <Scale className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Comparing...' : 'Compare Selected Paths'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
          {error}
        </div>
      )}

      {comparison.length > 0 && (
        <div className="bg-white border border-[#C4C6CF] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E0E2EB] bg-[#F5F3F6]">
                <th className="p-4 font-semibold text-[#0F294A] w-44">Criteria</th>
                {comparison.map((c) => (
                  <th key={c.careerTitle} className="p-4 font-semibold text-[#0F294A]">
                    {c.careerTitle}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E2EB]">
              <tr>
                <td className="p-4 font-medium text-[#44474E]">Education Requirements</td>
                {comparison.map((c) => (
                  <td key={c.careerTitle} className="p-4 text-[#1B1B1E]">{c.educationRequirements}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#44474E]">Core Skills</td>
                {comparison.map((c) => (
                  <td key={c.careerTitle} className="p-4 text-[#1B1B1E]">{c.coreSkills.join(', ')}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#44474E]">Time &amp; Cost (Estimate)</td>
                {comparison.map((c) => (
                  <td key={c.careerTitle} className="p-4 text-[#1B1B1E]">{c.learningTimeAndCost}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#44474E]">Beginner Projects</td>
                {comparison.map((c) => (
                  <td key={c.careerTitle} className="p-4 text-[#1B1B1E]">{c.beginnerProjects.join(', ')}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#44474E]">Entry-Level Roles</td>
                {comparison.map((c) => (
                  <td key={c.careerTitle} className="p-4 text-[#1B1B1E]">{c.entryLevelRoles.join(', ')}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#44474E]">Work Characteristics</td>
                {comparison.map((c) => (
                  <td key={c.careerTitle} className="p-4 text-[#1B1B1E]">{c.workCharacteristics}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#44474E]">Questions to Investigate</td>
                {comparison.map((c) => (
                  <td key={c.careerTitle} className="p-4 text-[#1B1B1E]">
                    <ul className="list-disc pl-4 space-y-1 text-xs">
                      {c.questionsToInvestigate.map((q, idx) => (
                        <li key={idx}>{q}</li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const STREAM_DATA = [
  {
    id: 'pcm',
    name: 'Science — PCM / MPC (Physics, Chemistry, Mathematics)',
    subjects: 'Physics, Chemistry, Mathematics, English + Computer Science / Economics / Physical Education',
    furtherStudy: 'B.Tech/B.E., B.Sc (CS, Math, Physics, Data Science), BCA, Architecture (B.Arch), Defence (NDA)',
    careers: 'Software Developer, Data Scientist, Mechanical/Civil/Electrical Engineer, Architect, Quantitative Analyst',
    advantages: 'Keeps technical, engineering, commerce, and humanities degree doors open later.',
    limitations: 'Demands consistent analytical practice in Mathematics and Physics; entrance exams can be competitive.',
    prerequisites: 'Strong comfort with Class 10 Algebra, Trigonometry, and basic Physics problem solving.',
  },
  {
    id: 'pcb',
    name: 'Science — PCB / BiPC (Physics, Chemistry, Biology)',
    subjects: 'Physics, Chemistry, Biology, English + Psychology / Biotechnology / Mathematics',
    furtherStudy: 'MBBS, BDS, B.Pharm, B.Sc Nursing, Biotechnology, Microbiology, Psychology, Allied Health',
    careers: 'Doctor, Pharmacist, Clinical Researcher, Biotechnologist, Physiotherapist, Nutritionist',
    advantages: 'Direct preparation for healthcare, medical sciences, and life sciences research.',
    limitations: 'Without Mathematics, pure engineering and some quantitative degrees require bridge eligibility checks.',
    prerequisites: 'Interest in human/plant biology, chemistry, and patient-care or laboratory work.',
  },
  {
    id: 'commerce',
    name: 'Commerce',
    subjects: 'Accountancy, Business Studies, Economics, English + Mathematics / Applied Math / Informatics Practices',
    furtherStudy: 'B.Com, BBA, BMS, BA Economics, CA, CS, CMA, Actuarial Science, CFA (later)',
    careers: 'Chartered Accountant, Financial Analyst, Business Operations, Digital Marketing, Product Management, Banking',
    advantages: 'Clear bridge into finance, business management, economics, and entrepreneurship.',
    limitations: 'Adding Mathematics or Applied Math widens eligibility for top Economics and Analytics degrees.',
    prerequisites: 'Comfort with structured numbers, business logic, and reading economic news.',
  },
  {
    id: 'humanities',
    name: 'Arts & Humanities',
    subjects: 'History, Political Science, Economics, Psychology, Sociology, Literature, Geography, Fine Arts',
    furtherStudy: 'BA/BA (Hons), Integrated Law (BA LLB), Design (B.Des), Journalism, Public Policy, Civil Services',
    careers: 'Lawyer, UX Researcher, Psychologist, Journalist, Policy Analyst, Civil Servant, Educator, Content Strategist',
    advantages: 'Deep strength in critical thinking, communication, society, law, and human-centered design.',
    limitations: 'Requires independent reading, writing clarity, and proactive portfolio/internship building.',
    prerequisites: 'Curiosity about people, writing, social systems, law, or creative communication.',
  },
  {
    id: 'vocational',
    name: 'Vocational, Polytechnic Diploma & Skill Pathways',
    subjects: 'Polytechnic Engineering Diplomas, ITI trades, NSQF skill tracks (IT, Healthcare, Design, Hospitality)',
    furtherStudy: '3-year Diploma after Class 10 + Lateral Entry into 2nd year B.Tech, Skill Universities, Apprenticeships',
    careers: 'Junior Technician, CAD Designer, Junior Web/IT Support, Lab Technician, Field Engineer',
    advantages: 'Practical, hands-on training with earlier entry into apprenticeships or lateral engineering.',
    limitations: 'Check state technical board accreditation and lateral-entry rules before enrolling.',
    prerequisites: 'Preference for practical workshops, applied skills, and earlier career readiness.',
  },
];

export function StreamGuidancePage({ onNavigate }: { onNavigate: (page: PageId) => void }) {
  const [selectedId, setSelectedId] = useState('pcm');
  const current = STREAM_DATA.find((s) => s.id === selectedId) || STREAM_DATA[0];

  return (
    <div className="flex flex-col gap-6">
      <header className="pb-4 border-b border-[#C4C6CF]">
        <h1 className="text-2xl font-bold text-[#1B1B1E]">Stream Guidance After Class 10</h1>
        <p className="text-sm text-[#44474E]">
          No stream is universally superior. Explore subjects, further degrees, trade-offs, and how to verify official CBSE, ICSE, or State Board rules.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {STREAM_DATA.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setSelectedId(st.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              st.id === selectedId
                ? 'bg-[#0F294A] text-white'
                : 'bg-white border border-[#C4C6CF] text-[#1B1B1E] hover:bg-[#F5F3F6]'
            }`}
          >
            {st.name.split(' (')[0]}
          </button>
        ))}
      </div>

      <article className="bg-white border border-[#C4C6CF] rounded-xl p-6 flex flex-col gap-4">
        <h2 className="text-xl font-bold text-[#0F294A]">{current.name}</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
          <div>
            <h3 className="font-semibold text-[#1B1B1E]">Typical Subjects</h3>
            <p className="mt-1 text-[#44474E]">{current.subjects}</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#1B1B1E]">Common Further-Study Options</h3>
            <p className="mt-1 text-[#44474E]">{current.furtherStudy}</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#1B1B1E]">Example Accessible Careers</h3>
            <p className="mt-1 text-[#44474E]">{current.careers}</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#1B1B1E]">Prerequisites &amp; Readiness</h3>
            <p className="mt-1 text-[#44474E]">{current.prerequisites}</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#047857]">Advantages</h3>
            <p className="mt-1 text-[#44474E]">{current.advantages}</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#B45309]">Limitations to Consider</h3>
            <p className="mt-1 text-[#44474E]">{current.limitations}</p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>How to verify local requirements:</strong> Confirm exact subject combinations offered at your school, minimum percentage cutoffs, and university entrance rules (e.g., CUET, JEE, NEET, CLAT, NATA) on official board and examination websites with a teacher or parent.
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="px-4 py-2 rounded-lg bg-[#0369A1] text-white text-sm font-medium cursor-pointer"
          >
            Explore Careers Matching My Profile
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mentor')}
            className="px-4 py-2 rounded-lg border border-[#C4C6CF] text-sm font-medium text-[#1B1B1E] hover:bg-[#F5F3F6] cursor-pointer"
          >
            Discuss Stream Choice with AI Mentor
          </button>
        </div>
      </article>
    </div>
  );
}
