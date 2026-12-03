# Career Guide

Career Guide is a full-stack personal AI career companion built to help students move from career confusion to a realistic education, skills, projects, and opportunity pathway.

## Features
- **Student Authentication & Profile Onboarding:** Progressive 4-step wizard for Class 10, Class 11/12, Diploma, and Undergraduate students with `scrypt` password hashing, HMAC session tokens, and password reset support.
- **AI Career Discovery & Comparison:** Uses `@google/genai` (`gemini-4-hydrogen`) via server-side API routes to explore fitting pathways, explain trade-offs, and compare up to 3 careers side by side.
- **Stream Guidance After Class 10:** Dedicated exploration for Science (PCM/PCB), Commerce, Arts & Humanities, and Vocational/Diploma tracks.
- **Personalized Roadmap & Skill Gap Analyzer:** Generates staged multi-phase roadmaps adapted to existing skills and daily study minutes, preserves completed tasks when goals change, and tracks skill readiness with project evidence links.
- **Projects, Courses, Hackathons & Internships:** Curated/demo catalogs with honest free/paid labels, official vs third-party source indicators, verification timestamps, saved opportunities, and an 8-stage application tracker.
- **Context-Aware AI Career Mentor:** Persistent multi-topic mentoring grounded in the student's actual profile, roadmap tasks, and study schedule.
- **Notifications, Privacy Controls & Admin Console:** Reminder preferences, JSON data export, account deletion, and role-protected content moderation.

## Local Setup
1. Copy `.env.example` to `.env` and configure `GEMINI_API_KEY`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development server (Express + Vite on port 3000):
   ```bash
   npm run dev
   ```
4. Build and start for production:
   ```bash
   npm run build
   npm start
   ```

## Demo Student Account
Click **Explore Demo Student (Aarav)** on the landing or login page to sign in as a seeded 2nd-year B.Tech CSE student (`aarav.kulkarni@demo.edu`) knowing Java Basics, SQL Basics, and Beginner Python with 45 mins/day.
