# PATHFINDER AI — MASTER BUILD PROMPT
## Authentication, Database & Student Onboarding

> **How to use:** Paste this entire file into your AI coding agent (Claude Code, Cursor, Lovable, Bolt, etc.) while it has access to the existing Pathfinder AI project folder.

## 0. EXECUTION RULES (READ FIRST)

- Work inside the **existing** Pathfinder AI project. Do not create a new project.
- Do not replace the current architecture or remove implemented features.
- Inspect the codebase first, then implement. Do not only explain or design.
- Never claim a feature works until you have actually tested it.
- Never hard-code secrets. Use environment variables and provide a `.env.example`.
- Security must be enforced at the database level (RLS), not only in the frontend.

---

# PATHFINDER AI --- Master Build Prompt

## Build a Personal AI Career Companion for Students

> **Mission:** Build a personal AI career companion that understands
> each student and guides them step by step from career confusion to a
> realistic education, skills, projects, opportunities, and first-job
> pathway.

------------------------------------------------------------------------

## 1. Product vision

Build a fully functional, full-stack web application for students who do
not know where to begin with their future.

Students often struggle to answer questions such as:

-   Which stream should I choose after Class 10?
-   Which course, degree, or college should I consider?
-   Which career paths fit my interests and strengths?
-   What should I learn next?
-   Which skills are required for my chosen career?
-   Which projects should I build at my current level?
-   Where can I find relevant courses and certifications?
-   Which hackathons, competitions, and events can I join?
-   Where can I find legitimate internships and entry-level jobs?
-   How do I prepare for my first internship or job?

Information is scattered across many websites. Pathfinder AI should
bring personalized guidance and relevant opportunities into one
connected experience.

Do **not** build another generic job portal, resume builder, static
course directory, or ordinary chatbot. Build an intelligent career
companion that remembers the student's goals and progress, explains its
recommendations, and helps the student take the next practical step.

The application should initially support the Indian education context,
including CBSE, ICSE, and state-board students, while keeping the
architecture extensible to other education systems.

## 2. Target users

Design for:

1.  Class 10 students choosing a stream or vocational pathway.
2.  Class 11 and 12 students exploring degrees and careers.
3.  Diploma and undergraduate students planning their careers.
4.  Students who need a structured skill-development plan.
5.  Students seeking projects, courses, certifications, and hackathons.
6.  Students searching for internships and their first full-time role.

Make the experience accessible to beginners. Explain unfamiliar terms
and avoid assuming that students already understand the job market.

## 3. Core product principles

Follow these principles throughout the product:

-   Personalize recommendations using the student's actual profile,
    goals, constraints, and progress.
-   Ask relevant follow-up questions when essential information is
    missing.
-   Explain why a recommendation is relevant instead of presenting
    unexplained scores.
-   Offer multiple reasonable pathways rather than forcing one career
    choice.
-   Respect budget, location, language, accessibility, and available
    study time.
-   Prefer free and low-cost learning resources when they fit the
    student's needs.
-   Break long-term goals into achievable weekly and daily actions.
-   Update the roadmap as the student's skills, interests, and
    circumstances change.
-   Distinguish verified facts, external listings, estimates, and
    AI-generated suggestions.
-   Never guarantee admission, employment, salary, internship selection,
    or career success.
-   Never invent companies, opportunities, eligibility rules, deadlines,
    prices, ratings, or links.
-   Protect student data and collect only information needed to provide
    the service.
-   Use age-appropriate language and safe defaults for younger students.

------------------------------------------------------------------------

# 4. Main modules

## Module 1 --- Student onboarding and profile

Create a guided onboarding flow that builds a useful student profile
without overwhelming the user.

Collect information progressively.

### Education details

-   Current education level: Class 10, Class 11, Class 12, diploma,
    undergraduate, or other.
-   Education board or university, where relevant.
-   Stream or subjects studied.
-   Current year or semester.
-   Academic subjects the student enjoys.
-   Subjects they find challenging.
-   Preferred study location or willingness to relocate, if relevant.

### Interests and preferences

-   Topics and activities the student enjoys.
-   Career areas they are curious about.
-   Preferred work styles and environments.
-   Whether they prefer practical, creative, analytical, people-focused,
    or research-oriented work.
-   Languages they prefer for learning.

### Skills and experience

-   Skills they already know.
-   Tools or technologies they have used.
-   Projects completed.
-   Courses and certifications completed.
-   Competitions, volunteering, or other experience.

### Constraints and goals

-   Short-term and long-term goals.
-   Available study time per day or week.
-   Approximate learning budget.
-   Preference for online, offline, or hybrid opportunities.
-   Location preferences for events and internships.

Allow users to skip nonessential questions and complete their profile
later. Clearly explain why sensitive or optional information is
requested. Do not ask for unnecessary personal details.

### Profile output

Generate a readable student profile containing: - Current education
stage. - Interests. - Existing strengths and skills. - Learning
preferences. - Constraints. - Stated goals. - Important unknowns that
may need clarification.

Let students edit their answers at any time.

## Module 2 --- AI career discovery engine

Create a career exploration system that helps students understand
possible directions.

The engine should: 1. Analyse the student's profile and stated
interests. 2. Identify several potentially suitable career directions.
3. Explain why each path may be worth exploring. 4. Explain required
education, subjects, and qualifications. 5. List core skills and typical
entry pathways. 6. Show examples of projects or experiences that help
students explore the field. 7. Explain possible challenges and
trade-offs. 8. Present adjacent and alternative career options. 9.
Suggest low-risk ways to test interest before making a major decision.

For each career option, display: - Career name and short description. -
Why it may fit the student's stated interests. - Relevant school
subjects or degree pathways. - Skills to develop. - Typical entry-level
roles. - Example projects or activities. - Possible study routes. -
Estimated learning effort, clearly labelled as an estimate. - Important
uncertainties or requirements to verify.

Do not present personality quizzes or AI predictions as scientific
diagnoses. Avoid claiming that a student is destined for a particular
profession.

### Stream guidance after Class 10

Support exploration of: - Science pathways, including PCM/MPC and
PCB/BiPC where applicable. - Commerce. - Arts and Humanities. -
Vocational, diploma, and skill-based pathways.

Explain: - Subjects and typical curriculum. - Common further-study
options. - Examples of careers that may become accessible. - Advantages,
limitations, and prerequisites. - How students can check local board,
institution, and entrance requirements.

Do not imply that one stream is universally superior. Explain that
available options depend on the student's interests, local rules, and
future qualifications.

### Career comparison

Allow students to compare up to three career paths side by side using: -
Education requirements. - Core skills. - Learning time and cost
considerations. - Typical beginner projects. - Entry-level role
examples. - Work characteristics. - Further questions to investigate.

## Module 3 --- Personalized career roadmap

This is the central feature of the application.

Once a student chooses a goal or a direction to explore, generate a
staged roadmap based on their current level.

Each roadmap must include: - Starting point and target. - Assumptions
used to create the plan. - Phases and milestones. - Topics and skills in
recommended order. - Learning resources. - Practical tasks. -
Projects. - Estimated time per task. - Weekly schedule based on
available study time. - Completion criteria. - Progress tracking. - Next
recommended action.

### Example roadmap: beginner Java software developer

**Phase 1 --- Programming foundations** - Understand what programming
is. - Learn Java syntax, variables, data types, operators, and
input/output. - Practise conditions, loops, arrays, and methods. -
Complete small exercises.

**Phase 2 --- Core Java** - Learn object-oriented programming. - Study
classes, objects, inheritance, interfaces, and polymorphism. - Learn
exception handling and collections. - Practise debugging and writing
readable code.

**Phase 3 --- Database foundations** - Learn relational database
concepts. - Practise SQL queries. - Understand keys, joins, constraints,
and normalization. - Connect Java applications to a database using JDBC.

**Phase 4 --- Tools and practical development** - Learn Git and GitHub
basics. - Build a small command-line or desktop application. - Build a
database-backed project. - Write a README and document how to run the
project.

**Phase 5 --- Web development pathway** - Learn HTTP and REST API
fundamentals. - Learn a suitable Java backend framework such as Spring
Boot when prerequisites are met. - Build and test a small REST API. -
Learn basic deployment concepts.

**Phase 6 --- Experience and career preparation** - Improve project
quality and documentation. - Participate in suitable beginner-friendly
hackathons. - Find internships whose eligibility matches the student's
education level. - Practise coding, SQL, and interview fundamentals. -
Prepare applications and track outcomes.

This is an illustrative path, not a fixed roadmap for every student.
Adapt it to the student's existing knowledge, target role, education
stage, and available time.

### Roadmap interaction

-   Mark tasks as not started, in progress, blocked, or completed.
-   Allow students to add notes and links.
-   Recalculate progress when tasks change.
-   Allow the student to pause, change, or replace a goal.
-   Explain what changes when the roadmap is updated.
-   Preserve completed work when a goal changes.
-   Provide a weekly review and a clear next action.

## Module 4 --- Skill gap analyser

Compare the student's current skills with the skills commonly required
for their selected target.

Display: - Skills the student has already demonstrated. - Skills they
are currently learning. - Skills they may need next. - Suggested
learning order. - Why each skill matters. - Evidence the student can use
to demonstrate the skill.

Use understandable status labels such as: - Not started. - Learning. -
Practised. - Demonstrated.

Do not imply that a self-reported skill is independently verified. Let
students attach project links or examples as evidence.

## Module 5 --- Project recommendation engine

Recommend projects matched to the student's current ability and target
career.

For each project, show: - Project title. - Problem statement. - What the
project does. - Why it is useful. - Prerequisite skills. - Technologies
required. - Difficulty level. - Estimated effort. - Step-by-step
milestones. - Expected deliverables. - Testing suggestions. - README and
GitHub publishing guidance. - Possible extensions for a more advanced
version.

Provide beginner, intermediate, and advanced projects. Explain
prerequisites and do not overwhelm beginners with projects beyond their
current level.

Examples for a beginner software-development pathway: - Calculator or
unit converter. - Student record management application. - Library
management system. - Expense tracker. - Database-backed task manager. -
Simple REST API.

Avoid presenting copied tutorial projects as original work. Encourage
students to understand, customize, test, and document their projects.

## Module 6 --- Courses and learning resources

Create a resource discovery experience that recommends learning
materials based on the roadmap and skill gaps.

Resource types: - Free courses. - Paid courses. - Official
documentation. - Video tutorials. - Practice platforms. - Certification
programmes. - Books and guided learning paths.

For each resource, display: - Name. - Provider. - Skills covered. -
Level. - Estimated duration, if published. - Price and currency, if
verified. - Whether the learning content is free. - Whether a
certificate is available. - Whether the certificate is free or paid. -
Language, if known. - Direct official link. - Date last checked.

Prioritize free and reputable resources where suitable. Never label a
course or certificate free unless the available source supports that
claim. If pricing or certificate details are unknown, say so.

## Module 7 --- Hackathon and competition discovery

Recommend relevant events based on: - Student's education level and
eligibility. - Skills and technologies. - Interests. - Online or offline
preference. - Location. - Event dates and registration deadlines.

For each event, display: - Event name. - Organizer. - Brief
description. - Eligibility. - Required skills or team rules. -
Registration deadline. - Event date. - Online/offline format. -
Location, if applicable. - Official registration link. - Last verified
date.

Provide: - Search and filters. - Save/bookmark action. - Deadline
reminders. - A checklist for preparation. - A way to record
participation and outcomes.

Never fabricate an event or deadline. If live data is unavailable,
clearly label sample/demo records and do not present them as upcoming
real events.

## Module 8 --- Internship and entry-level job discovery

Build a personalized opportunity matching engine, not a generic job
board.

Find and recommend: - Beginner-friendly internships. - Software
development internships. - Java internships. - SQL and database
internships. - AI and data-related internships. - Other opportunities
relevant to the student's selected career. - Entry-level roles when the
student meets the requirements.

Match opportunities against: - Education level. - Eligibility. -
Skills. - Projects and experience. - Location and work mode. -
Availability. - Career goal.

For each listing, display: - Company or organization. - Role title. -
Description. - Required and preferred skills. - Education and
eligibility requirements. - Experience requirements. - Paid, unpaid, or
not disclosed status. - Compensation, only when published. - Location
and work mode. - Application deadline, if available. - Official
application link. - Source. - Last verified date.

Prioritize official employer career pages and trustworthy sources.
Clearly flag third-party listings and encourage students to verify the
employer before applying.

Do not: - Invent listings or application URLs. - Claim a listing is
active without evidence. - Guarantee that a student is eligible. - Apply
to opportunities automatically. - Ask students to share passwords,
payment details, or unnecessary identity documents.

Provide a saved-opportunities area and an application tracker with
statuses such as: - Interested. - To review. - Preparing. - Applied. -
Interview. - Closed. - Not selected. - Offer received.

## Module 9 --- Context-aware AI career mentor

Build an AI mentor that uses the student's saved profile, goals,
roadmap, and progress.

It must not behave like an isolated generic chatbot.

Example conversations:

**Student:** "I know Java basics and SQL. What should I learn next?"

**AI:** Check the student's current roadmap and completed topics.
Recommend the next logical step, explain why, and give a practical task.

**Student:** "I only have 30 minutes daily."

**AI:** Adjust the schedule to fit the available time and show a
realistic weekly plan.

**Student:** "I don't know which career to choose."

**AI:** Ask a small number of meaningful questions, help compare
options, and suggest low-risk ways to explore them.

**Student:** "I completed my SQL certification."

**AI:** Ask for confirmation or evidence if needed, update the profile
when confirmed, and recommend the next milestone.

### Mentor behaviour

-   Use relevant saved student context.
-   Refer to actual roadmap tasks and progress.
-   Ask clarifying questions when needed.
-   Give specific, actionable steps.
-   Explain recommendations and uncertainty.
-   Offer alternatives when appropriate.
-   Avoid generic motivational filler.
-   Avoid pretending to have checked live information when it has not.
-   Clearly distinguish advice from verified external facts.
-   Keep responses age-appropriate and supportive.

Provide conversation history and allow users to start a new topic. Let
students review and edit the profile information used for
personalization.

## Module 10 --- Progress dashboard

Create a personalized dashboard showing: - Current career goal or
exploration goal. - Current roadmap phase. - Overall roadmap progress. -
Current learning tasks. - Skills acquired and in progress. - Projects
completed. - Courses completed. - Saved hackathons and upcoming
deadlines. - Saved internships and application statuses. - Weekly
learning activity. - Recent milestones. - Next recommended action.

Use clear charts and progress indicators. Do not use misleading scores
or compare students against one another.

## Module 11 --- Notifications and reminders

Provide optional reminders for: - Daily or weekly learning tasks. -
Roadmap milestones. - Hackathon deadlines. - Course completion
targets. - Internship application deadlines. - Weekly progress reviews.

Let users control notification preferences and quiet periods. Do not
send unnecessary or excessive notifications.

## Module 12 --- Admin and content management

Provide a protected admin area for authorized administrators to: -
Review and manage resource records. - Review opportunity source
status. - Mark outdated listings. - Manage categories and tags. - Review
user-reported inaccurate content. - View aggregate product usage without
exposing unnecessary student details.

Use role-based access control. Ordinary students must never access admin
functions.

------------------------------------------------------------------------

# 5. Application pages and navigation

Create the following connected pages:

1.  Landing page.
2.  Sign up.
3.  Login.
4.  Onboarding assessment.
5.  Student profile.
6.  Career discovery.
7.  Career comparison.
8.  Stream guidance.
9.  Career roadmap.
10. Skill gap analyser.
11. Project recommendations.
12. Courses and resources.
13. Hackathon discovery.
14. Internship and job discovery.
15. Saved opportunities.
16. Application tracker.
17. AI career mentor.
18. Progress dashboard.
19. Notifications.
20. Settings and privacy controls.
21. Admin content management.

Use a consistent sidebar or navigation system on authenticated pages.
Ensure every navigation item leads to a working page.

------------------------------------------------------------------------

# 6. User experience and visual design

Create a polished, modern SaaS product that feels trustworthy,
welcoming, and easy for students to understand.

### Design references

Take inspiration from the clarity and usability of products such as
Linear, Notion, and modern learning dashboards. Do not copy their
branding or layouts.

### Visual direction

-   Clean, minimal interface.
-   Deep navy or dark blue as the primary colour.
-   White or light neutral backgrounds.
-   One restrained accent colour.
-   Clear typography and hierarchy.
-   Consistent spacing.
-   Reusable cards and components.
-   Subtle borders and shadows.
-   Rounded corners used consistently.
-   Responsive layouts for desktop, tablet, and mobile.
-   Accessible colour contrast.
-   Clear empty, loading, success, and error states.

Avoid: - Excessive gradients. - Too many colours. - Cluttered
dashboards. - Unnecessary animations. - Fake charts or meaningless
statistics. - Decorative buttons that do nothing. - Dense forms that
overwhelm students.

### Landing page

Clearly communicate: - The problem students face. - How the career
companion works. - The step-by-step student journey. - Core features. -
A clear call to action to start onboarding.

Do not use unsupported claims such as guaranteed placements or
guaranteed career success.

------------------------------------------------------------------------

# 7. Technical architecture

Build a complete, maintainable full-stack application.

### Frontend

Preferred stack: - React. - TypeScript. - Tailwind CSS. - Reusable
component system. - Responsive layouts. - Form validation. - Accessible
interactions.

### Backend

Preferred stack: - Node.js. - Express.js or an equivalent framework. -
REST API or a clearly documented alternative. - Input validation. -
Authentication and authorization middleware. - Rate limiting for
sensitive endpoints. - Centralized error handling.

### Database

Preferred: - PostgreSQL, optionally through Supabase.

Use migrations and proper relational design. Do not rely on browser
local storage as the only persistent database.

### Authentication

Implement: - Student registration. - Login and logout. - Secure password
handling through a trusted authentication provider or established
library. - Protected routes. - Session management. - Password reset flow
where supported. - Role-based authorization.

### AI integration

-   Connect to an LLM through secure backend endpoints.
-   Never expose secret API keys in frontend code.
-   Use structured system prompts for each task.
-   Validate model outputs before saving or displaying them.
-   Use student profile and progress as relevant context.
-   Keep AI context scoped to the authenticated student.
-   Handle timeouts, rate limits, and provider errors.
-   Provide useful fallback behaviour when AI is unavailable.

### External data integrations

Use official APIs or reputable sources where available for: - Courses
and learning resources. - Hackathons and competitions. - Internships and
jobs. - Education and qualification information.

Respect API terms, source terms, robots policies, and rate limits. Do
not scrape restricted sites or bypass access controls. Store source URLs
and timestamps for external records.

When no reliable integration is available, provide a clearly labelled
curated or demo dataset and an admin workflow to update it.

------------------------------------------------------------------------

# 8. Suggested database schema

Design a normalized schema with appropriate indexes, foreign keys,
timestamps, and ownership rules.

Suggested entities:

-   `users`
-   `student_profiles`
-   `education_records`
-   `career_interests`
-   `career_options`
-   `career_recommendations`
-   `career_goals`
-   `roadmaps`
-   `roadmap_phases`
-   `roadmap_tasks`
-   `skills`
-   `student_skills`
-   `projects`
-   `project_recommendations`
-   `courses`
-   `learning_resources`
-   `saved_resources`
-   `hackathons`
-   `saved_hackathons`
-   `opportunities`
-   `saved_opportunities`
-   `applications`
-   `learning_progress`
-   `ai_conversations`
-   `ai_messages`
-   `notifications`
-   `notification_preferences`
-   `content_sources`
-   `admin_audit_logs`

Every student-owned record must be protected by user ownership checks.
If using Supabase, implement Row Level Security policies. Do not rely
only on frontend checks for data protection.

------------------------------------------------------------------------

# 9. AI system design

Create separate AI workflows rather than sending every request to one
vague prompt.

Suggested workflows:

1.  **Profile interpreter:** Summarizes the student's interests, skills,
    constraints, and unknowns.
2.  **Career explorer:** Generates possible career directions with
    explanations and caveats.
3.  **Career comparator:** Compares selected paths using consistent
    criteria.
4.  **Roadmap planner:** Creates staged plans based on the student's
    starting point and time availability.
5.  **Skill gap analyser:** Compares current skills with target
    requirements.
6.  **Project recommender:** Selects projects with appropriate
    prerequisites.
7.  **Resource matcher:** Matches verified learning resources to roadmap
    tasks.
8.  **Opportunity matcher:** Ranks sourced opportunities against
    eligibility and preferences.
9.  **Progress reviewer:** Summarizes completed work and proposes next
    steps.
10. **Career mentor:** Answers questions using the student's relevant
    saved context.

### Structured output

Use validated JSON schemas for AI-generated records where practical. For
example, a roadmap task should have fields such as: - `title` -
`description` - `phase` - `estimated_minutes` - `prerequisites` -
`completion_criteria` - `resource_ids` - `status`

Validate all generated data before persisting it. Handle malformed
output safely.

### Personalization

Use the minimum relevant student context for each request. Do not send
unrelated profile details to the model. Explain when recommendations are
based on incomplete information.

### Opportunity matching

Separate two tasks: - AI can explain relevance and help rank
opportunities. - The source system must provide the actual listing,
eligibility, deadline, and application URL.

AI must never manufacture missing listing facts.

------------------------------------------------------------------------

# 10. Privacy, safety, and trust

Students may be minors. Design the platform with strong privacy and
safety protections.

-   Collect only necessary information.
-   Explain why information is requested.
-   Provide profile editing and account deletion options.
-   Use secure authentication and authorization.
-   Encrypt data in transit.
-   Store secrets securely.
-   Avoid exposing student information to other users.
-   Do not sell student data.
-   Do not display private profile information publicly by default.
-   Do not request passwords for external websites.
-   Do not automatically submit applications.
-   Do not recommend suspicious opportunities.
-   Provide a way to report inaccurate or unsafe listings.
-   Use age-appropriate language.
-   Do not make high-stakes education decisions on behalf of students.
-   Encourage students to confirm important admission and qualification
    requirements with official institutions and trusted adults.

------------------------------------------------------------------------

# 11. Functional requirements and acceptance criteria

The application is not complete unless the following end-to-end flows
work.

### Flow A --- New student

1.  Student opens the application.
2.  Student creates an account.
3.  Student completes onboarding.
4.  Profile is saved to the database.
5.  AI generates career directions with explanations.
6.  Student explores and selects a direction.
7.  Student receives a personalized roadmap.

### Flow B --- Learning progress

1.  Student opens the roadmap.
2.  Student starts a task.
3.  Student completes the task.
4.  Progress is saved.
5.  Dashboard updates.
6.  AI mentor can use the updated progress.
7.  Next recommended action is displayed.

### Flow C --- Project discovery

1.  Student opens project recommendations.
2.  Projects are filtered by current skills and goal.
3.  Student opens a project.
4.  Prerequisites and milestones are displayed.
5.  Student saves the project.
6.  Project progress can be tracked.

### Flow D --- Opportunity discovery

1.  Student opens hackathons or internships.
2.  Relevant opportunities are shown from actual stored sources.
3.  Student filters by eligibility, location, date, or work mode.
4.  Student opens the official source.
5.  Student saves the opportunity.
6.  Student tracks the application or participation status.

### Flow E --- Returning student

1.  Student logs in again.
2.  Previous profile and progress are loaded.
3.  The roadmap remains available.
4.  Completed tasks remain completed.
5.  AI mentor uses relevant saved context.
6.  Recommendations reflect the latest progress.

### General requirements

-   Registration and login work.
-   All forms validate input.
-   Data persists after logout.
-   Protected pages require authentication.
-   Students cannot access another student's private data.
-   Search and filters work.
-   Save and unsave actions work.
-   All buttons have real actions.
-   Loading and error states are implemented.
-   External links are valid and clearly identified.
-   Empty states explain what the student can do next.
-   The application works on mobile and desktop.
-   No API secret is exposed in client code.
-   Demo data is visibly labelled as demo data.
-   No feature falsely claims to use live data.

------------------------------------------------------------------------

# 12. Development strategy

Build the product in stages. Prioritize a complete working student
journey over a large number of unfinished modules.

### Stage 1 --- Working foundation

-   Project setup.
-   Design system.
-   Database.
-   Authentication.
-   Student onboarding.
-   Student profile.

### Stage 2 --- Core AI experience

-   Career discovery.
-   Career comparison.
-   Career goal selection.
-   Personalized roadmap generation.
-   Roadmap persistence.

### Stage 3 --- Learning execution

-   Skill gap analyser.
-   Project recommendations.
-   Course and resource discovery.
-   Task completion and progress tracking.

### Stage 4 --- Opportunities

-   Hackathon discovery.
-   Internship and job discovery.
-   Search and filters.
-   Saved opportunities.
-   Application tracker.
-   Source verification and timestamps.

### Stage 5 --- Ongoing mentorship

-   Context-aware AI mentor.
-   Weekly progress review.
-   Dynamic roadmap updates.
-   Notifications and reminders.
-   Profile and privacy controls.

### Stage 6 --- Quality and deployment

-   Test all critical flows.
-   Fix bugs.
-   Improve accessibility.
-   Test responsive behaviour.
-   Review security and database policies.
-   Add setup documentation.
-   Deploy the application.

Do not claim a stage is complete until its acceptance criteria pass.

------------------------------------------------------------------------

# 13. Demo scenario for the final presentation

The final demonstration should show one complete, believable student
journey.

**Example student:** A second-year undergraduate student who knows basic
Java and SQL, has beginner-level Python knowledge, and can study for 30
minutes per day.

Demonstrate:

1.  The student signs up and completes onboarding.
2.  The AI summarizes the student's current profile.
3.  The AI presents several career directions and explains them.
4.  The student chooses Java software development as a goal.
5.  The platform generates a roadmap based on existing skills.
6.  The student sees Java, SQL, Git, projects, and backend development
    in a sensible learning order.
7.  The student receives beginner-appropriate project suggestions.
8.  The platform recommends relevant learning resources.
9.  The student discovers eligible hackathons and internship listings.
10. The student saves an opportunity.
11. The student marks a learning task complete.
12. The dashboard updates.
13. The AI mentor recommends the next step using the updated progress.

The demo must use clearly labelled sample records wherever live sources
are not connected. Do not present sample opportunities as real openings.

------------------------------------------------------------------------

# 14. Final deliverables

Deliver:

1.  A complete working web application.
2.  Responsive frontend.
3.  Functional backend.
4.  Database schema and migrations.
5.  Authentication and protected routes.
6.  AI integration with secure server-side API calls.
7.  Student onboarding and profile management.
8.  Personalized career discovery.
9.  Dynamic roadmap generation and tracking.
10. Skill gap analysis.
11. Project recommendations.
12. Learning resource discovery.
13. Hackathon discovery.
14. Internship and job opportunity discovery.
15. Context-aware AI career mentor.
16. Progress dashboard.
17. Saved opportunities and application tracking.
18. Error handling and loading states.
19. Seed/demo data clearly marked as such.
20. Automated tests for critical flows.
21. README with setup and deployment instructions.
22. `.env.example` containing variable names only, never real secrets.

------------------------------------------------------------------------

# 15. Instructions to the AI coding agent

Act as a senior product engineer, full-stack architect, AI engineer, UX
designer, and quality engineer.

Before coding: 1. Inspect the existing project and identify its
framework and current structure. 2. Reuse working code where
appropriate. 3. Propose a concise implementation plan. 4. Identify
required external services and environment variables. 5. Identify which
features can work immediately and which depend on external APIs.

While coding: 1. Build reusable components and maintainable modules. 2.
Use typed interfaces and validate data. 3. Implement real database
persistence. 4. Keep secrets on the server. 5. Connect every visible
control to a real action. 6. Test each critical user journey. 7. Use
realistic, clearly labelled demo data where integrations are
unavailable. 8. Do not silently substitute static mockups for promised
AI or live functionality. 9. Keep the UI consistent and accessible. 10.
Document limitations honestly.

If an API key or external integration is unavailable, build the
integration interface and a clearly labelled fallback. Do not pretend
the integration is live.

Do not stop after creating the landing page or dashboard. Continue until
the core end-to-end student journey works.

At the end, report: - What is implemented. - What has been tested. -
What requires API keys or external configuration. - What is still
incomplete. - How to run the project locally. - How to deploy it.

## Final product test

A student should be able to open Pathfinder AI confused about their
future, share enough information for the platform to understand their
situation, explore suitable directions, choose a goal, receive a
realistic personalized roadmap, take learning actions, discover relevant
opportunities, and return later to continue from where they stopped.

**Build a working personal AI career companion --- not slides, not a
static prototype, and not just a chatbot.**
