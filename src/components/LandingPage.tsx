import { Compass, ArrowRight, CheckCircle2, BookOpen, Briefcase, ShieldCheck } from 'lucide-react';
import type { PageId } from '../types';

interface LandingPageProps {
  onNavigate: (page: PageId) => void;
  onDemoSignIn: () => void;
  demoLoading: boolean;
  demoError?: string;
}

export function LandingPage({ onNavigate, onDemoSignIn, demoLoading, demoError }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#FAF9FC] text-[#1B1B1E] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="border-b border-[#E0E2EB] bg-white">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0F294A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-5 h-5 text-[#0369A1]" aria-hidden="true" />
            <span>Career Guide</span>
          </button>

          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#44474E]">
            <a href="#problem" className="hover:text-[#0F294A] hover:underline whitespace-nowrap shrink-0 transition-colors">
              Why It Helps
            </a>
            <a href="#journey" className="hover:text-[#0F294A] hover:underline whitespace-nowrap shrink-0 transition-colors">
              How It Works
            </a>
            <a href="#modules" className="hover:text-[#0F294A] hover:underline whitespace-nowrap shrink-0 transition-colors">
              Core Modules
            </a>
            <a href="#trust" className="hover:text-[#0F294A] hover:underline whitespace-nowrap shrink-0 transition-colors">
              Safety &amp; Trust
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-3.5 py-2 text-sm font-medium text-[#0F294A] hover:bg-[#F5F3F6] rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F294A] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Start Onboarding
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-[1280px] mx-auto px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center gap-6">
            <p className="text-sm font-medium text-[#0369A1]">
              Personal AI career companion for students · Class 10 to first internship
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold leading-[1.15] tracking-tight text-[#0F294A] text-balance">
              Move from career confusion to a clear, step-by-step pathway.
            </h1>
            <p className="text-base leading-relaxed text-[#44474E] max-w-xl">
              Career Guide connects your current school stream, college subjects, existing skills, and daily study time into one practical roadmap — paired with skill gap checks, beginner projects, learning resources, and verified opportunity tracking.
            </p>
            {demoError && (
              <div role="alert" className="p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
                {demoError}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0369A1] text-white font-medium text-sm hover:bg-[#0C4A6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Build Your Career Plan</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onDemoSignIn}
                disabled={demoLoading}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#C4C6CF] text-[#1B1B1E] font-medium text-sm hover:bg-[#F5F3F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <span>{demoLoading ? 'Loading Demo...' : 'Explore Demo Student (Aarav)'}</span>
              </button>
            </div>
            <p className="text-xs text-[#565F6E]">
              Built for CBSE, ICSE, State Board, Diploma, and Undergraduate students. Never guarantees admissions or job offers.
            </p>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-xl overflow-hidden border border-[#E0E2EB] bg-[#EBF1FF] min-h-[280px] flex items-center justify-center relative">
              <img
                src="/src/assets/images/hero_career_guide_1796298151419.jpg"
                alt="Student reviewing a structured career roadmap and code on a desk in natural daylight"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* The Student Problem */}
        <section id="problem" className="border-t border-[#E0E2EB] bg-white py-14">
          <div className="max-w-[1280px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <h2 className="text-2xl font-bold text-[#0F294A] text-balance">
                Why scattered advice leaves students stuck
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#44474E]">
                Information about streams after Class 10, degree paths, skills, projects, and internships lives across dozens of disconnected sites. Most portals show static lists without checking what you already know or how many minutes a day you can study.
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-lg border border-[#E0E2EB] bg-[#FAF9FC]">
                <h3 className="text-base font-semibold text-[#1B1B1E]">Explained choices, not blind scores</h3>
                <p className="mt-1.5 text-sm text-[#44474E]">
                  Understand why a career direction fits your interests, what subjects it requires, and low-risk weekend ways to test it first.
                </p>
              </div>
              <div className="p-5 rounded-lg border border-[#E0E2EB] bg-[#FAF9FC]">
                <h3 className="text-base font-semibold text-[#1B1B1E]">Respects your time &amp; budget</h3>
                <p className="mt-1.5 text-sm text-[#44474E]">
                  Whether you have 30 minutes daily or zero course budget, roadmaps adapt and prioritize free, reputable learning materials.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Step Student Journey */}
        <section id="journey" className="max-w-[1280px] mx-auto px-6 py-14">
          <h2 className="text-2xl font-bold text-[#0F294A] mb-8">The 4-step student journey</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <article className="p-5 rounded-lg bg-white border border-[#E0E2EB] flex flex-col gap-2">
              <span className="font-mono text-xs font-medium text-[#0369A1]">01</span>
              <h3 className="text-base font-semibold text-[#1B1B1E]">Guided Onboarding</h3>
              <p className="text-sm text-[#44474E]">
                Share your education stage, favorite subjects, existing skills, and daily study time — skipping anything optional.
              </p>
            </article>
            <article className="p-5 rounded-lg bg-white border border-[#E0E2EB] flex flex-col gap-2">
              <span className="font-mono text-xs font-medium text-[#0369A1]">02</span>
              <h3 className="text-base font-semibold text-[#1B1B1E]">Discover &amp; Compare</h3>
              <p className="text-sm text-[#44474E]">
                Explore Class 10 streams or career pathways side by side with clear trade-offs, prerequisites, and entry roles.
              </p>
            </article>
            <article className="p-5 rounded-lg bg-white border border-[#E0E2EB] flex flex-col gap-2">
              <span className="font-mono text-xs font-medium text-[#0369A1]">03</span>
              <h3 className="text-base font-semibold text-[#1B1B1E]">Execute Your Roadmap</h3>
              <p className="text-sm text-[#44474E]">
                Follow staged weekly tasks, build level-matched projects, and log progress with an AI mentor who sees your actual tasks.
              </p>
            </article>
            <article className="p-5 rounded-lg bg-white border border-[#E0E2EB] flex flex-col gap-2">
              <span className="font-mono text-xs font-medium text-[#0369A1]">04</span>
              <h3 className="text-base font-semibold text-[#1B1B1E]">Track Opportunities</h3>
              <p className="text-sm text-[#44474E]">
                Filter curated hackathons and entry-level internships by eligibility, save deadlines, and track every application.
              </p>
            </article>
          </div>
        </section>

        {/* Core Modules */}
        <section id="modules" className="border-t border-[#E0E2EB] bg-white py-14">
          <div className="max-w-[1280px] mx-auto px-6">
            <h2 className="text-2xl font-bold text-[#0F294A] mb-8">One connected workspace</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-lg border border-[#E0E2EB] flex flex-col gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#047857]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#1B1B1E]">Personalized Roadmaps &amp; Skill Gaps</h3>
                <p className="text-sm text-[#44474E]">
                  Skips topics you already know, updates progress automatically when tasks finish, and preserves completed work if you switch goals.
                </p>
              </div>
              <div className="p-6 rounded-lg border border-[#E0E2EB] flex flex-col gap-3">
                <BookOpen className="w-5 h-5 text-[#0369A1]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#1B1B1E]">Projects, Courses &amp; AI Mentor</h3>
                <p className="text-sm text-[#44474E]">
                  Beginner-to-advanced project milestones with README guidance, honest free/paid course labeling, and a context-aware mentor.
                </p>
              </div>
              <div className="p-6 rounded-lg border border-[#E0E2EB] flex flex-col gap-3">
                <Briefcase className="w-5 h-5 text-[#4338CA]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#1B1B1E]">Hackathons &amp; Internship Tracker</h3>
                <p className="text-sm text-[#44474E]">
                  Clearly distinguishes curated sample listings from official sources, highlights verification dates, and manages your application pipeline.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Trust */}
        <section id="trust" className="max-w-[1280px] mx-auto px-6 py-14">
          <div className="p-6 lg:p-8 rounded-lg bg-[#0F294A] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <ShieldCheck className="w-6 h-6 text-[#B0C8F1] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-xl font-bold">Built for student privacy and honest guidance</h2>
                <p className="mt-2 text-sm text-[#EBF1FF] leading-relaxed">
                  Career Guide collects only what is needed to tailor your learning plan. Sample or demo listings are visibly marked, no guarantees of placement are ever made, and you can export or delete your account data anytime.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="px-5 py-3 rounded-lg bg-[#0369A1] hover:bg-[#0C4A6E] text-white font-medium text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Create Student Account
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E0E2EB] bg-white py-6">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#565F6E]">
          <span>Career Guide · Personal AI Career Companion</span>
          <span>Always confirm college admissions and eligibility directly on official institutional portals.</span>
        </div>
      </footer>
    </div>
  );
}
