import { db } from './db.ts';
import { hashPassword } from './auth.ts';

export function seedDatabase(): void {
  seedCatalogData();
  seedDemoStudent();
}

function seedCatalogData(): void {
  const projectCount = (db.prepare('SELECT COUNT(*) AS count FROM projects').get() as { count: number }).count;
  if (projectCount === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (
        title, problem_statement, description, why_useful,
        prerequisites_json, technologies_json, difficulty, estimated_hours,
        milestones_json, deliverables_json, testing_tips, github_guidance,
        extensions_json, target_career, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const projects = [
      [
        'Command-Line Unit & Currency Converter',
        'Students need a structured way to practice functions, conditionals, and input validation before tackling complex applications.',
        'Build an interactive CLI tool in Java or Python that converts units (temperature, length, weight) and validates user input cleanly.',
        'Builds confidence with loops, methods, switch statements, and handling invalid console input without crashing.',
        JSON.stringify(['Variables & data types', 'Conditionals & loops', 'Basic methods/functions']),
        JSON.stringify(['Java 17', 'Scanner / CLI']),
        'Beginner',
        4,
        JSON.stringify([
          'Design menu structure and conversion formulas',
          'Implement pure conversion methods with input validation',
          'Add loop so user can perform multiple conversions',
          'Write unit tests or test cases for edge values'
        ]),
        JSON.stringify(['Working CLI program', 'Sample input/output transcript', 'README with run instructions']),
        'Test negative temperatures, zero values, and non-numeric inputs to make sure exceptions are handled.',
        'Create a clear README explaining prerequisites (JDK version), compile command, and sample output.',
        JSON.stringify(['Save conversion history to a local text file', 'Add custom unit presets']),
        'Java Software Developer',
      ],
      [
        'Student Record Management System (Java + JDBC + SQL)',
        'Colleges and student clubs frequently track student records in error-prone spreadsheets without relational integrity.',
        'Create a console or desktop application that performs Create, Read, Update, and Delete (CRUD) operations on student records backed by SQL.',
        'Directly connects Core Java OOP concepts with SQL queries, PreparedStatements, and exception handling.',
        JSON.stringify(['Java OOP (Classes & Objects)', 'Basic SQL (SELECT, INSERT, UPDATE, DELETE)', 'Exception Handling']),
        JSON.stringify(['Java', 'JDBC', 'SQLite / PostgreSQL', 'Git']),
        'Beginner',
        10,
        JSON.stringify([
          'Design normalized student and course tables with primary/foreign keys',
          'Create Java model classes and a DAO (Data Access Object) layer',
          'Connect Java to SQL using JDBC PreparedStatements',
          'Handle SQLExceptions gracefully and validate roll numbers'
        ]),
        JSON.stringify(['SQL schema script', 'Java DAO classes', 'Menu-driven CLI', 'Documented GitHub repository']),
        'Verify duplicate roll numbers are rejected and SQL injection characters like quotes do not break queries.',
        'Never commit database passwords; include a schema.sql file and screenshots of terminal runs in README.',
        JSON.stringify(['Export student roster to CSV', 'Add GPA calculation and sorting']),
        'Java Software Developer',
      ],
      [
        'Personal Expense & Budget Tracker with Categories',
        'Students managing pocket money or hostel budgets struggle to see where monthly expenses go.',
        'Build a structured expense tracker with category summaries, monthly budget warnings, and persistent SQL storage.',
        'Teaches relational aggregation queries (SUM, GROUP BY), date filtering, and clean separation of business logic.',
        JSON.stringify(['OOP & Collections (ArrayList/HashMap)', 'SQL GROUP BY & JOINs']),
        JSON.stringify(['Java', 'SQL', 'Maven / Gradle']),
        'Intermediate',
        14,
        JSON.stringify([
          'Model Expenses and Categories tables in SQL',
          'Implement add/edit/delete expense workflows',
          'Generate monthly category breakdown reports using SQL aggregation',
          'Add budget threshold alerts when spending exceeds 80%'
        ]),
        JSON.stringify(['Database schema', 'Reporting service', 'Unit tests for budget math']),
        'Test boundary dates (month-end) and empty months to ensure reports never divide by zero.',
        'Include an architecture diagram or folder tree in your README and tag v1.0 release on GitHub.',
        JSON.stringify(['Add recurring expense templates', 'Expose JSON endpoints using Spring Boot']),
        'Java Software Developer',
      ],
      [
        'Library Book Borrowing & Fine REST API',
        'Transitioning from console apps to backend engineering requires understanding HTTP, JSON, and REST endpoints.',
        'Build a backend REST API with Spring Boot to manage books, members, borrow/return workflows, and overdue fine calculations.',
        'Demonstrates real-world backend skills sought in Java & Backend Developer internships.',
        JSON.stringify(['Core Java & Collections', 'SQL & Joins', 'HTTP & JSON basics']),
        JSON.stringify(['Java', 'Spring Boot', 'PostgreSQL / H2', 'REST API']),
        'Intermediate',
        18,
        JSON.stringify([
          'Bootstrap Spring Boot project with Web & Data JPA / JDBC',
          'Create Book and Member entities and repository layer',
          'Implement REST endpoints for borrow, return, and availability search',
          'Write integration tests and Postman/curl collection'
        ]),
        JSON.stringify(['REST API source code', 'OpenAPI / curl test guide', 'Unit tests for fine calculation']),
        'Verify borrowing an out-of-stock book returns HTTP 409 Conflict instead of negative stock.',
        'Publish a clean curl command guide in README so reviewers can test every endpoint in 2 minutes.',
        JSON.stringify(['Add pagination and search filters', 'Containerize with Docker']),
        'Java Software Developer',
      ],
      [
        'Board Exam & Study Time Planner (Python / Web)',
        'School and first-year students struggle to balance challenging subjects with fixed daily study slots.',
        'Build an interactive study planner that allocates weekly minutes across subjects based on difficulty and exam dates.',
        'Ideal first full-stack or Python project showing algorithmic thinking and user-centered design.',
        JSON.stringify(['Basic Python or JavaScript', 'Lists/Arrays & Dictionaries']),
        JSON.stringify(['Python', 'HTML/CSS or React', 'SQLite']),
        'Beginner',
        8,
        JSON.stringify([
          'Collect subject list, weekly hours, and priority weights',
          'Write scheduling logic to distribute daily 30-45 min blocks',
          'Persist completed sessions and recalculate remaining hours'
        ]),
        JSON.stringify(['Working planner app', 'Sample weekly schedule export', 'README']),
        'Test edge cases where total required hours exceed available time.',
        'Explain the scheduling logic clearly in your README.',
        JSON.stringify(['Add Pomodoro timer', 'Export schedule to ICS calendar file']),
        'Full-Stack Web Developer',
      ],
      [
        'Public Data Explorer & Visual Storytelling Notebook',
        'Aspiring data analysts need practice cleaning real CSV datasets rather than only running toy examples.',
        'Analyze an open dataset (e.g., Indian literacy, rainfall, or public transit stats), clean missing values, and present 4 clear charts with caveats.',
        'Builds practical SQL/Pandas data cleaning, visualization, and honest interpretation skills.',
        JSON.stringify(['Python basics', 'CSV / Tabular data concepts']),
        JSON.stringify(['Python', 'Pandas', 'SQL', 'Matplotlib']),
        'Beginner',
        10,
        JSON.stringify([
          'Download a public government or Kaggle CSV dataset',
          'Document missing values and data types',
          'Run exploratory SQL/Pandas aggregations',
          'Create 4 labeled charts with takeaways and limitations'
        ]),
        JSON.stringify(['Jupyter Notebook or script', 'Cleaned CSV', 'Summary markdown report']),
        'Verify totals match raw data and explicitly note correlation vs causation caveats.',
        'Include dataset source URL and license in the top section of your README.',
        JSON.stringify(['Build a small interactive web dashboard for the charts']),
        'Data & AI Analyst',
      ],
    ];

    for (const p of projects) {
      insertProject.run(...p);
    }
  }

  const resourceCount = (db.prepare('SELECT COUNT(*) AS count FROM learning_resources').get() as { count: number }).count;
  if (resourceCount === 0) {
    const insertResource = db.prepare(`
      INSERT INTO learning_resources (
        title, provider, resource_type, skills_covered_json, level, duration_text,
        price_text, is_free_content, has_certificate, certificate_free, language,
        official_url, last_checked, target_career, is_flagged, is_outdated, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 1)
    `);

    const resources = [
      [
        'Java Programming (MOOC)',
        'University of Helsinki',
        'Free course',
        JSON.stringify(['Java Basics', 'OOP', 'Collections', 'Exception Handling']),
        'Beginner',
        '~14 weeks self-paced',
        'Free',
        1,
        1,
        1,
        'English',
        'https://java-programming.mooc.fi/',
        '2026-12-01',
        'Java Software Developer',
      ],
      [
        'SQLBolt — Interactive SQL Lessons',
        'SQLBolt',
        'Practice platform',
        JSON.stringify(['SQL Queries', 'JOINs', 'Aggregations', 'Schema Basics']),
        'Beginner',
        '~4 hours',
        'Free',
        1,
        0,
        null,
        'English',
        'https://sqlbolt.com/',
        '2026-12-01',
        'Java Software Developer',
      ],
      [
        'Programming in Java',
        'NPTEL (IIT Kharagpur)',
        'Certification programme',
        JSON.stringify(['Core Java', 'OOP', 'Multithreading', 'JDBC']),
        'Beginner to Intermediate',
        '12 weeks',
        'Free to learn; exam fee ~INR 1,000 for certificate',
        1,
        1,
        0,
        'English',
        'https://nptel.ac.in/',
        '2026-12-01',
        'Java Software Developer',
      ],
      [
        'Pro Git Book (Official)',
        'Git SCM',
        'Official documentation',
        JSON.stringify(['Git', 'Branching', 'GitHub Workflows']),
        'Beginner',
        'Self-paced reference',
        'Free',
        1,
        0,
        null,
        'English',
        'https://git-scm.com/book/en/v2',
        '2026-12-01',
        'Java Software Developer',
      ],
      [
        'Spring Boot Official Guides',
        'Spring.io',
        'Official documentation',
        JSON.stringify(['Spring Boot', 'REST APIs', 'Database Integration']),
        'Intermediate',
        '2-3 hours per guide',
        'Free',
        1,
        0,
        null,
        'English',
        'https://spring.io/guides',
        '2026-12-01',
        'Java Software Developer',
      ],
      [
        'CS50x: Introduction to Computer Science',
        'Harvard / edX',
        'Free course',
        JSON.stringify(['Programming Logic', 'C', 'Python', 'SQL', 'Web Basics']),
        'Beginner',
        '~11 weeks',
        'Free audit; verified certificate paid',
        1,
        1,
        0,
        'English',
        'https://cs50.harvard.edu/x/',
        '2026-12-01',
        'Full-Stack Web Developer',
      ],
      [
        'MDN Web Docs — Learn Web Development',
        'Mozilla',
        'Official documentation',
        JSON.stringify(['HTML', 'CSS', 'JavaScript', 'HTTP', 'Accessibility']),
        'Beginner',
        'Self-paced',
        'Free',
        1,
        0,
        null,
        'English',
        'https://developer.mozilla.org/en-US/docs/Learn',
        '2026-12-01',
        'Full-Stack Web Developer',
      ],
      [
        'Kaggle Learn: Intro to SQL & Python',
        'Kaggle',
        'Practice platform',
        JSON.stringify(['Python', 'Pandas', 'SQL']),
        'Beginner',
        '4-6 hours per track',
        'Free',
        1,
        1,
        1,
        'English',
        'https://www.kaggle.com/learn',
        '2026-12-01',
        'Data & AI Analyst',
      ],
      [
        'NCERT & CBSE Career Guidance Compendium',
        'CBSE Academic',
        'Guided learning path',
        JSON.stringify(['Stream Selection', 'Vocational Options', 'Degree Pathways']),
        'Class 10-12',
        'Reference handbook',
        'Free',
        1,
        0,
        null,
        'English / Hindi',
        'https://cbseacademic.nic.in/',
        '2026-12-01',
        'Stream & Career Exploration',
      ],
    ];

    for (const r of resources) {
      insertResource.run(...r);
    }
  }

  const hackCount = (db.prepare('SELECT COUNT(*) AS count FROM hackathons').get() as { count: number }).count;
  if (hackCount === 0) {
    const insertHack = db.prepare(`
      INSERT INTO hackathons (
        name, organizer, description, eligibility, required_skills_json,
        registration_deadline, event_date, format, location, official_url,
        last_verified, is_demo, is_outdated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)
    `);

    const hacks = [
      [
        'Smart India Hackathon (Sample Edition)',
        'Ministry of Education Innovation Cell',
        'National problem-solving competition where college student teams build software or hardware prototypes for public-sector problem statements.',
        'Undergraduate & diploma students in recognized Indian institutions (team of 6)',
        JSON.stringify(['Problem Solving', 'Java / Python / Web', 'Teamwork']),
        '2026-12-22',
        '2027-01-18',
        'Hybrid',
        'Pan-India Nodal Centres + Online',
        'https://www.sih.gov.in/',
        '2026-12-01',
      ],
      [
        'Flipkart GRiD — Software Development Track (Demo)',
        'Flipkart Engineering',
        'Annual engineering campus challenge testing algorithmic fundamentals, system thinking, and software project building.',
        'B.Tech / B.E. / M.Tech students across India',
        JSON.stringify(['DSA Basics', 'Java / C++ / Python', 'SQL']),
        '2027-01-05',
        '2027-01-24',
        'Online',
        'Online',
        'https://unstop.com/',
        '2026-12-01',
      ],
      [
        'Google Solution Challenge (Demo Listing)',
        'Google Developer Groups on Campus',
        'Build practical software solutions addressing local community needs using open web, mobile, or cloud technologies.',
        'University students aged 18+ (individual or team up to 4)',
        JSON.stringify(['Git', 'Web / Mobile / Backend', 'Project Documentation']),
        '2027-02-15',
        '2027-03-10',
        'Online',
        'Online',
        'https://developers.google.com/community',
        '2026-12-01',
      ],
      [
        'Young Innovators School & Junior Tech Challenge (Demo)',
        'Atal Innovation Mission / CBSE Partner Network',
        'Beginner-friendly design and coding showcase for Class 10-12 students exploring STEM, commerce tech, and social impact.',
        'Class 9 to Class 12 students',
        JSON.stringify(['Logical Thinking', 'Presentation', 'Basic Coding or No-Code']),
        '2027-01-20',
        '2027-02-08',
        'Online',
        'Online',
        'https://aim.gov.in/',
        '2026-12-01',
      ],
    ];

    for (const h of hacks) {
      insertHack.run(...h);
    }
  }

  const oppCount = (db.prepare('SELECT COUNT(*) AS count FROM opportunities').get() as { count: number }).count;
  if (oppCount === 0) {
    const insertOpp = db.prepare(`
      INSERT INTO opportunities (
        company, role_title, description, required_skills_json, preferred_skills_json,
        education_req, experience_req, compensation_status, compensation_text,
        location, work_mode, deadline, official_url, source_name, is_third_party,
        last_verified, target_career, is_demo, is_outdated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)
    `);

    const opps = [
      [
        'Zoho Corp',
        'Software Developer Intern (Java & SQL)',
        'Work with product engineering teams on backend modules, database queries, and automated unit tests.',
        JSON.stringify(['Java Basics', 'OOP', 'SQL']),
        JSON.stringify(['Git', 'JDBC', 'Debugging']),
        '2nd or 3rd year B.Tech / B.Sc / BCA / Diploma',
        'No prior internship required; 1-2 personal projects recommended',
        'Paid',
        'Stipend published on official campus portal (varies by track)',
        'Chennai, India',
        'Hybrid',
        '2027-01-15',
        'https://www.zoho.com/careers/',
        'Zoho Official Careers (Demo Sample)',
        0,
        '2026-12-01',
        'Java Software Developer',
      ],
      [
        'Razorpay',
        'Backend Engineering Intern',
        'Assist backend engineers with API endpoints, SQL schema migrations, and service reliability checks.',
        JSON.stringify(['Java or Go or Python', 'SQL', 'REST API Basics']),
        JSON.stringify(['Git', 'Spring Boot', 'Unit Testing']),
        'Undergraduate CS / IT student (2nd year+)',
        'Portfolio project with REST API or database integration',
        'Paid',
        'Competitive monthly stipend (confirm on official careers page)',
        'Bengaluru, India',
        'Onsite',
        '2027-01-25',
        'https://razorpay.com/jobs/',
        'Razorpay Careers (Demo Sample)',
        0,
        '2026-11-30',
        'Java Software Developer',
      ],
      [
        'Postman Student Programs',
        'API & Developer Relations Intern (Remote)',
        'Build beginner API tutorials, test collections, and help student communities learn HTTP and REST fundamentals.',
        JSON.stringify(['HTTP & REST Basics', 'Technical Writing', 'Git']),
        JSON.stringify(['JavaScript or Java', 'Open Source']),
        'Currently enrolled undergraduate student',
        'Beginner friendly; community or documentation examples helpful',
        'Paid',
        'Stipend disclosed during role listing cycle',
        'Remote (India)',
        'Remote',
        '2027-02-01',
        'https://www.postman.com/company/careers/',
        'Postman Official Careers (Demo Sample)',
        0,
        '2026-12-01',
        'Full-Stack Web Developer',
      ],
      [
        'NIC / Digital India Internship Scheme',
        'Student Data & Software Trainee',
        'Structured government technology internship working on public dashboards, SQL datasets, and portal accessibility.',
        JSON.stringify(['SQL', 'Python or Java', 'Documentation']),
        JSON.stringify(['Data Cleaning', 'Web Basics']),
        'Indian undergraduate students with ≥60% marks (verify official circular)',
        'Beginner / academic projects accepted',
        'Paid',
        'INR 10,000/month (per historical scheme guidelines — verify official notice)',
        'New Delhi / Remote',
        'Hybrid',
        '2027-01-30',
        'https://www.nic.in/',
        'NIC Official Portal (Demo Sample)',
        0,
        '2026-11-28',
        'Data & AI Analyst',
      ],
      [
        'Community Tech Listing (Third-Party Aggregator Sample)',
        'Junior Java & Database Trainee',
        'Assist a small SaaS team in maintaining SQL reports and Java utility scripts. Always verify employer registration before applying.',
        JSON.stringify(['Core Java', 'SQL']),
        JSON.stringify(['GitHub']),
        'Diploma or Undergraduate student',
        'Beginner',
        'Not disclosed',
        'Compensation not disclosed in sample listing',
        'Pune, India',
        'Remote',
        'Not disclosed',
        'https://www.ncs.gov.in/',
        'Third-Party Aggregator (Verify Directly)',
        1,
        '2026-11-25',
        'Java Software Developer',
      ],
    ];

    for (const o of opps) {
      insertOpp.run(...o);
    }
  }
}

function seedDemoStudent(): void {
  const demoEmail = 'aarav.kulkarni@demo.edu';
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail) as { id: number } | undefined;
  if (existing) {
    enrichDemoStudentDetails(existing.id);
    return;
  }

  const passwordHash = hashPassword('DemoStudent123!');
  const userInsert = db
    .prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(demoEmail, 'Aarav Kulkarni', passwordHash, 'student');
  const userId = Number(userInsert.lastInsertRowid);

  db.prepare(`
    INSERT INTO student_profiles (
      user_id, education_level, board_or_university, stream_or_major, current_year,
      enjoyed_subjects, challenging_subjects, preferred_location, willing_to_relocate,
      interests_json, career_curiosity_json, work_style, preferred_languages_json,
      known_skills_json, tools_used_json, completed_projects_text, completed_certs_text,
      experience_text, short_term_goal, long_term_goal, daily_study_minutes,
      monthly_budget_inr, study_mode, event_location_pref, profile_summary,
      unknowns_json, onboarding_completed
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `).run(
    userId,
    'Undergraduate',
    'Pune University (SPPU)',
    'B.Tech Computer Science & Engineering',
    '2nd Year • Semester 3',
    'Object-Oriented Programming, Database Management Systems',
    'Discrete Mathematics, System Architecture',
    'Pune / Bengaluru / Remote',
    1,
    JSON.stringify(['Backend engineering', 'Building practical tools', 'Databases']),
    JSON.stringify(['Java Software Developer', 'Backend Engineer', 'Data & AI Analyst']),
    'Analytical & practical problem solving',
    JSON.stringify(['English', 'Marathi', 'Hindi']),
    JSON.stringify(['Java Basics', 'SQL Basics', 'Beginner Python', 'Git']),
    JSON.stringify(['IntelliJ IDEA', 'VS Code', 'GitHub', 'PostgreSQL']),
    'CLI Unit Converter in Java; Mini College Timetable SQL Schema',
    'SQLBolt Interactive Track; Git Foundations',
    'College Coding Club volunteer (weekly peer debugging sessions)',
    'Build a JDBC database project and prepare for summer Java internships',
    'Become a reliable Java Backend Software Developer',
    45,
    0,
    'online',
    'Pune or Online',
    'Aarav is a 2nd-year B.Tech CSE student with solid Java basics, introductory SQL, beginner Python, and Git habits. With 45 minutes daily and a preference for free, reputable resources, a staged Java + Database + Spring Boot pathway matches his current foundation.',
    JSON.stringify([
      'Confirm whether college semester exams require pausing project work in April',
      'Verify official internship eligibility rules for 2nd-year students at target companies',
    ])
  );

  // Seed career directions for Aarav
  const insertDir = db.prepare(`
    INSERT INTO career_directions (
      user_id, title, short_description, fit_reason, required_education,
      core_skills_json, entry_roles_json, sample_projects_json, study_routes_json,
      estimated_effort, challenges_tradeoffs, uncertainties_to_verify,
      adjacent_options_json, low_risk_experiments_json, is_selected
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertDir.run(
    userId,
    'Java Software Developer',
    'Design and maintain reliable applications, backend services, and database-driven tools using Core Java, SQL, and Spring Boot.',
    'Matches your existing Java Basics and SQL foundation while letting you build database-backed projects in 45 mins/day.',
    'B.Tech/B.E., B.Sc CS, BCA, or MCA with strong coding & project portfolio',
    JSON.stringify(['Core Java & OOP', 'SQL & Relational Modeling', 'JDBC', 'Git & GitHub', 'Spring Boot & REST APIs']),
    JSON.stringify(['Junior Java Developer', 'Software Developer Intern', 'Backend Trainee']),
    JSON.stringify(['Student Record Management System (JDBC)', 'Expense Tracker', 'Library REST API']),
    JSON.stringify(['Continue B.Tech CSE + Helsinki Java MOOC + JDBC/Spring Boot portfolio']),
    'Estimated 4–6 months of consistent 45-min daily practice to become internship-ready',
    'Enterprise Java stacks take longer to set up than Python scripts; requires patience with OOP design and debugging.',
    'Verify whether target companies require Data Structures & Algorithms rounds for 2nd-year internships.',
    JSON.stringify(['Backend Engineer', 'QA Automation Engineer (Java + Selenium)', 'Database Developer']),
    JSON.stringify(['Build a 2-table JDBC CLI app this weekend', 'Read one Spring Boot REST guide']),
    1
  );

  insertDir.run(
    userId,
    'Data & AI Analyst',
    'Turn structured datasets into clear insights using SQL, Python, data visualization, and statistical reasoning.',
    'Leverages your SQL basics and beginner Python interest with strong analytical problem-solving.',
    'Undergraduate degree in CS, Statistics, Mathematics, Commerce, or Economics + portfolio notebooks',
    JSON.stringify(['Advanced SQL', 'Python & Pandas', 'Data Visualization', 'Statistics Basics']),
    JSON.stringify(['Data Analyst Intern', 'Business Intelligence Trainee']),
    JSON.stringify(['Public Data Explorer Notebook', 'Student Attendance SQL Dashboard']),
    JSON.stringify(['Kaggle Learn free tracks + public dataset storytelling projects']),
    'Estimated 3–5 months at 45 mins/day',
    'Requires strong comfort with messy real-world numbers and communicating caveats clearly.',
    'Check if roles in your target city prefer Tableau/Power BI alongside Python.',
    JSON.stringify(['Business Analyst', 'Data Engineer']),
    JSON.stringify(['Complete 3 Kaggle SQL exercises', 'Analyze one public CSV dataset']),
    0
  );

  insertDir.run(
    userId,
    'Full-Stack Web Developer',
    'Build end-to-end web applications combining accessible frontend interfaces with REST APIs and databases.',
    'Appeals to practical tool builders who want visible browser interfaces paired with SQL backends.',
    'Any degree or diploma with live deployed web projects and strong fundamentals',
    JSON.stringify(['HTML/CSS', 'JavaScript/TypeScript', 'React', 'SQL', 'REST APIs']),
    JSON.stringify(['Frontend Intern', 'Full-Stack Trainee']),
    JSON.stringify(['Study Planner Web App', 'Course Resource Bookmark Manager']),
    JSON.stringify(['MDN Web Docs + CS50x + small full-stack CRUD projects']),
    'Estimated 5–7 months at 45 mins/day',
    'Frontend ecosystems evolve rapidly; beginners can get overwhelmed without focusing on fundamentals first.',
    'Check if you enjoy UI layout & CSS debugging as much as backend logic.',
    JSON.stringify(['Backend Engineer', 'Product Engineer']),
    JSON.stringify(['Build a single interactive HTML/JS tool in 90 minutes']),
    0
  );

  // Seed active roadmap
  const roadmapRes = db
    .prepare(`
      INSERT INTO roadmaps (user_id, career_goal, starting_point, assumptions_json, daily_minutes, is_active)
      VALUES (?, ?, ?, ?, ?, 1)
    `)
    .run(
      userId,
      'Java Software Developer',
      '2nd-year B.Tech CSE student knowing Java Basics, SQL Basics, Beginner Python, and Git',
      JSON.stringify([
        '45 minutes of focused study per day (~5.25 hours/week)',
        'Prioritizing free, reputable courses and official documentation',
        'Skipping introductory variables/loops since Java Basics are already known',
      ]),
      45
    );
  const roadmapId = Number(roadmapRes.lastInsertRowid);

  const insertTask = db.prepare(`
    INSERT INTO roadmap_tasks (
      roadmap_id, user_id, phase_number, phase_title, title, description,
      estimated_minutes, prerequisites_json, completion_criteria, resource_title,
      resource_url, status, notes, evidence_link, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tasks: Array<[number, string, string, string, number, string[], string, string, string, string, string, string, number]> = [
    [1, 'Phase 1: Foundations Review', 'Verify Java syntax, methods & arrays', 'Review method overloading, arrays, and String handling with small console exercises.', 45, ['Java Basics'], 'Solve 5 array/string exercises without IDE autocomplete errors', 'Helsinki Java MOOC Part 1-3', 'https://java-programming.mooc.fi/', 'completed', 'Completed during Sem 2 lab revision.', 'https://github.com/aarav-demo/java-syntax-practice', 1],
    [1, 'Phase 1: Foundations Review', 'Practice Git branching and GitHub commits', 'Create a repository, commit on a feature branch, and merge cleanly.', 30, ['Git basics'], 'Push a multi-commit repo with a clear README.md', 'Pro Git Book', 'https://git-scm.com/book/en/v2', 'completed', 'Done for college timetable schema repo.', 'https://github.com/aarav-demo/timetable-sql', 2],
    [2, 'Phase 2: Core Java & SQL', 'Review Java classes, constructors & encapsulation', 'Understand access modifiers, constructors, and clean class responsibilities.', 45, ['Methods & Arrays'], 'Write a Student and Course class pair with private fields and validation', 'Helsinki Java MOOC Part 4-5', 'https://java-programming.mooc.fi/', 'completed', 'Reviewed constructors and getters/setters.', 'https://github.com/aarav-demo/cli-unit-converter', 3],
    [2, 'Phase 2: Core Java & SQL', 'Practice Exception Handling (try-catch-finally)', 'Handle checked vs unchecked exceptions and custom validation errors cleanly.', 40, ['Core Java Classes'], 'Build an input validator that handles NumberFormatException and custom InvalidMarksException', 'NPTEL Java Week 6', 'https://nptel.ac.in/', 'in_progress', 'Working on custom exception class today.', '', 4],
    [2, 'Phase 2: Core Java & SQL', 'Write 4 SQL INNER JOIN queries for Student DB schema', 'Practice relational joins, primary/foreign keys, and GROUP BY summaries.', 35, ['SQL Basics'], 'Execute 4 multi-table JOIN queries and verify outputs', 'SQLBolt Interactive', 'https://sqlbolt.com/', 'not_started', '', '', 5],
    [2, 'Phase 2: Core Java & SQL', 'Master Java Collections (ArrayList, HashMap, Set)', 'Choose the right collection for lookup speed, uniqueness, and ordering.', 60, ['Core Java OOP'], 'Refactor a list-search loop to use HashMap lookup', 'Helsinki Java MOOC Part 8-9', 'https://java-programming.mooc.fi/', 'not_started', '', '', 6],
    [3, 'Phase 3: Database Integration', 'Connect Java to SQL via JDBC PreparedStatement', 'Execute parameterized SELECT/INSERT/UPDATE queries from Java safely.', 90, ['Core Java', 'SQL JOINs', 'Exception Handling'], 'Insert and query student rows from Java without string concatenation', 'NPTEL Java JDBC Module', 'https://nptel.ac.in/', 'not_started', '', '', 7],
    [3, 'Phase 3: Database Integration', 'Build Student Record Management System project', 'Combine OOP, Collections, Exception Handling, and JDBC into one tested CLI project.', 180, ['JDBC'], 'Working GitHub repo with schema.sql, README, and CRUD test run', 'Career Guide Project Spec', '', 'not_started', '', '', 8],
    [4, 'Phase 4: Web & Spring Boot', 'Understand HTTP methods, status codes & JSON', 'Learn GET/POST/PUT/DELETE semantics and REST resource design.', 45, ['Java OOP'], 'Document 5 API endpoints for a Library system on paper/markdown', 'MDN HTTP Overview', 'https://developer.mozilla.org/en-US/docs/Web/HTTP', 'not_started', '', '', 9],
    [4, 'Phase 4: Web & Spring Boot', 'Build first Spring Boot REST API', 'Create controller, service, and database repository layers.', 150, ['HTTP basics', 'JDBC'], 'Run local API and test all CRUD endpoints via curl', 'Spring Boot Official Guides', 'https://spring.io/guides', 'not_started', '', '', 10],
    [5, 'Phase 5: Experience & Internships', 'Participate in a beginner-friendly hackathon', 'Pick a saved hackathon, form a small team, and ship a working prototype.', 180, ['Git', 'One working project'], 'Submit prototype + demo notes before deadline', 'Hackathons Discovery', '', 'not_started', '', '', 11],
    [5, 'Phase 5: Experience & Internships', 'Prepare 2 Java + SQL internship applications', 'Verify eligibility, polish GitHub READMEs, and practice explaining your JDBC project.', 60, ['Student Record Project'], 'Submit 2 verified applications and log them in Application Tracker', 'Internships Discovery', '', 'not_started', '', '', 12],
  ];

  for (const t of tasks) {
    insertTask.run(
      roadmapId,
      userId,
      t[0],
      t[1],
      t[2],
      t[3],
      t[4],
      JSON.stringify(t[5]),
      t[6],
      t[7],
      t[8],
      t[9],
      t[10],
      t[11],
      t[12]
    );
  }

  // Seed skills for Aarav
  const insertSkill = db.prepare(`
    INSERT INTO student_skills (user_id, skill_name, category, status, evidence_url, why_it_matters, target_role)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const skills: Array<[string, string, string, string, string, string]> = [
    ['Java Basics (Syntax, Loops, Methods)', 'Language', 'demonstrated', 'https://github.com/aarav-demo/cli-unit-converter', 'Core syntax foundation required before OOP or frameworks.', 'Java Software Developer'],
    ['Git & GitHub Workflows', 'Tooling', 'demonstrated', 'https://github.com/aarav-demo/timetable-sql', 'Essential for collaboration and publishing portfolio projects.', 'Java Software Developer'],
    ['SQL Basics & Relational Queries', 'Database', 'practised', 'https://github.com/aarav-demo/sqlbolt-queries', 'Almost every Java backend application reads and writes relational data.', 'Java Software Developer'],
    ['Python Basics (Scripting & Loops)', 'Language', 'practised', '', 'Helpful secondary scripting language for quick automation and data tasks.', 'Java Software Developer'],
    ['OOP & Java Collections', 'Core Java', 'learning', '', 'Used daily to structure domain models and data in memory.', 'Java Software Developer'],
    ['Exception Handling & Debugging', 'Core Java', 'learning', '', 'Prevents silent crashes and improves reliability in real projects.', 'Java Software Developer'],
    ['JDBC Database Connectivity', 'Database', 'not_started', '', 'Bridges Core Java code to SQL databases cleanly.', 'Java Software Developer'],
    ['Spring Boot & REST APIs', 'Backend Framework', 'not_started', '', 'Industry-standard framework for Java internship roles.', 'Java Software Developer'],
    ['Unit Testing (JUnit)', 'Quality', 'not_started', '', 'Demonstrates engineering maturity to internship interviewers.', 'Java Software Developer'],
  ];
  for (const s of skills) {
    insertSkill.run(userId, s[0], s[1], s[2], s[3], s[4], s[5]);
  }

  // Seed saved projects, resources, hackathons, and applications for Aarav
  db.prepare(`
    INSERT INTO student_projects (user_id, project_id, status, completed_milestones_json, repo_url, notes)
    VALUES
      (?, 1, 'completed', '[0,1,2,3]', 'https://github.com/aarav-demo/cli-unit-converter', 'Built during semester break with unit validation and README.'),
      (?, 2, 'in_progress', '[0,1]', 'https://github.com/aarav-demo/student-record-jdbc', 'Designed normalized SQL tables and DAO classes; wiring JDBC PreparedStatements next.'),
      (?, 3, 'saved', '[]', '', 'Planned next project after finishing JDBC Student Record CRUD.')
  `).run(userId, userId, userId);

  db.prepare(`
    INSERT INTO saved_resources (user_id, resource_id, completed)
    VALUES (?, 1, 0), (?, 2, 1), (?, 3, 0), (?, 4, 1)
  `).run(userId, userId, userId, userId);

  db.prepare(`
    INSERT INTO saved_hackathons (user_id, hackathon_id, status, outcome_notes, reminder_enabled)
    VALUES
      (?, 1, 'preparing', 'Formed 4-member CSE team; drafting solution pitch for campus innovation track.', 1),
      (?, 2, 'saved', 'Reviewing Round 1 DSA & SQL practice problems before registration closes.', 1)
  `).run(userId, userId);

  db.prepare(`
    INSERT INTO applications (user_id, opportunity_id, status, notes, applied_date)
    VALUES
      (?, 1, 'Preparing', 'Polishing JDBC Student Record project & README before submitting.', ''),
      (?, 2, 'Interested', 'Check 2nd-year internship eligibility criteria on official portal.', ''),
      (?, 3, 'Applied', 'Submitted GitHub links and API notes on official careers form; awaiting review.', '2026-11-29'),
      (?, 4, 'To review', 'Confirm Semester 3 transcript scan requirement before Jan 30 deadline.', '')
  `).run(userId, userId, userId, userId);

  // Seed 7-day study logs
  const insertLog = db.prepare('INSERT INTO study_logs (user_id, log_date, minutes, task_title) VALUES (?, ?, ?, ?)');
  const logEntries = [
    ['2026-11-27', 45, 'Java constructors review'],
    ['2026-11-28', 50, 'SQL SELECT & WHERE exercises'],
    ['2026-11-29', 35, 'Git branch practice'],
    ['2026-11-30', 55, 'OOP encapsulation practice'],
    ['2026-12-01', 45, 'Try-catch introduction'],
    ['2026-12-02', 55, 'Student DB schema draft'],
    ['2026-12-03', 30, 'Custom validation exceptions'],
  ];
  for (const l of logEntries) {
    insertLog.run(userId, l[0], l[1], l[2]);
  }

  // Seed notifications & preferences
  db.prepare('INSERT INTO notification_preferences (user_id, daily_reminders, deadline_alerts, weekly_digest) VALUES (?, 1, 1, 1)').run(userId);
  const insertNotif = db.prepare('INSERT INTO notifications (user_id, title, body, category, is_read) VALUES (?, ?, ?, ?, ?)');
  insertNotif.run(userId, 'Next Phase 2 Milestone Ready', 'Complete Exception Handling to unlock your JDBC Student Record project.', 'milestone', 0);
  insertNotif.run(userId, 'Hackathon Deadline Reminder (Demo)', 'Smart India Hackathon (Sample Edition) closes registration on 22 Dec 2026.', 'deadline', 0);
  insertNotif.run(userId, 'Application Follow-up Reminder', 'Check your Postman Student Programs application status and attach your updated JDBC repo link to Zoho prep.', 'opportunity', 0);
  insertNotif.run(userId, 'Weekly Study Summary', 'You logged 315 minutes across 7 active days this week.', 'review', 1);

  // Seed initial mentor conversations
  const convRes1 = db
    .prepare('INSERT INTO ai_conversations (user_id, title) VALUES (?, ?)')
    .run(userId, 'Phase 2 Java & SQL Study Plan');
  const convId1 = Number(convRes1.lastInsertRowid);
  const insertMsg = db.prepare('INSERT INTO ai_messages (conversation_id, user_id, role, content) VALUES (?, ?, ?, ?)');
  insertMsg.run(convId1, userId, 'user', 'I know Java basics and SQL. What should I learn next with 45 minutes a day?');
  insertMsg.run(
    convId1,
    userId,
    'assistant',
    'Looking at your Phase 2 roadmap, you have already completed Java syntax, Git branching, and class/constructor reviews. Your next practical step is **Exception Handling (`try-catch-finally`)**, followed by **4 SQL `INNER JOIN` queries** and **Java Collections (`ArrayList`, `HashMap`)**.\n\n**Today’s 45-minute split:**\n1. **25 mins:** Build a small input validator catching `NumberFormatException`.\n2. **20 mins:** Write 2 `INNER JOIN` queries on your Student DB schema.\n\nFinishing Exception Handling and Collections prepares you directly for your Phase 3 **Student Record Management System (JDBC)** project.'
  );

  const convRes2 = db
    .prepare('INSERT INTO ai_conversations (user_id, title) VALUES (?, ?)')
    .run(userId, 'Summer Internship Portfolio Review');
  const convId2 = Number(convRes2.lastInsertRowid);
  insertMsg.run(convId2, userId, 'user', 'Is my CLI Unit Converter plus an in-progress JDBC project enough to start applying?');
  insertMsg.run(
    convId2,
    userId,
    'assistant',
    'Your CLI Unit Converter shows clean syntax and validation, and finishing the **Student Record Management System (JDBC)** will give you a much stronger database-backed project for **Zoho Corp** and **Razorpay** backend intern roles.\n\nBefore marking Zoho as Applied:\n- Push `schema.sql` and a sample terminal output to your `student-record-jdbc` repo.\n- Document how `PreparedStatement` prevents SQL injection in your README.\n- Keep your Postman application tracked while building.'
  );

  db.prepare(`INSERT OR REPLACE INTO admin_config (key, value) VALUES ('demo_seed_version', 'v2')`).run();
}

function enrichDemoStudentDetails(userId: number): void {
  const ver = db.prepare(`SELECT value FROM admin_config WHERE key = 'demo_seed_version'`).get() as { value: string } | undefined;
  if (ver?.value === 'v2') return;

  // Backfill repo URLs & project tracking
  db.prepare(`
    UPDATE student_projects
    SET repo_url = 'https://github.com/aarav-demo/cli-unit-converter',
        notes = 'Built during semester break with unit validation and README.'
    WHERE user_id = ? AND project_id = 1 AND COALESCE(repo_url, '') = ''
  `).run(userId);

  db.prepare(`
    UPDATE student_projects
    SET completed_milestones_json = '[0,1]',
        repo_url = 'https://github.com/aarav-demo/student-record-jdbc',
        notes = 'Designed normalized SQL tables and DAO classes; wiring JDBC PreparedStatements next.'
    WHERE user_id = ? AND project_id = 2 AND COALESCE(repo_url, '') = ''
  `).run(userId);

  db.prepare(`
    INSERT OR IGNORE INTO student_projects (user_id, project_id, status, completed_milestones_json, repo_url, notes)
    VALUES (?, 3, 'saved', '[]', '', 'Planned next project after finishing JDBC Student Record CRUD.')
  `).run(userId);

  // Backfill roadmap evidence links on completed tasks
  db.prepare(`
    UPDATE roadmap_tasks SET evidence_link = 'https://github.com/aarav-demo/java-syntax-practice'
    WHERE user_id = ? AND sort_order = 1 AND COALESCE(evidence_link, '') = ''
  `).run(userId);
  db.prepare(`
    UPDATE roadmap_tasks SET evidence_link = 'https://github.com/aarav-demo/timetable-sql'
    WHERE user_id = ? AND sort_order = 2 AND COALESCE(evidence_link, '') = ''
  `).run(userId);
  db.prepare(`
    UPDATE roadmap_tasks SET evidence_link = 'https://github.com/aarav-demo/cli-unit-converter'
    WHERE user_id = ? AND sort_order = 3 AND COALESCE(evidence_link, '') = ''
  `).run(userId);

  // Backfill SQL evidence & Python skill
  db.prepare(`
    UPDATE student_skills SET evidence_url = 'https://github.com/aarav-demo/sqlbolt-queries'
    WHERE user_id = ? AND skill_name = 'SQL Basics & Relational Queries' AND COALESCE(evidence_url, '') = ''
  `).run(userId);
  db.prepare(`
    INSERT OR IGNORE INTO student_skills (user_id, skill_name, category, status, evidence_url, why_it_matters, target_role)
    VALUES (?, 'Python Basics (Scripting & Loops)', 'Language', 'practised', '', 'Helpful secondary scripting language for quick automation and data tasks.', 'Java Software Developer')
  `).run(userId);

  // Backfill saved resource #3
  db.prepare(`INSERT OR IGNORE INTO saved_resources (user_id, resource_id, completed) VALUES (?, 3, 0)`).run(userId);

  // Backfill hackathon prep notes
  db.prepare(`
    UPDATE saved_hackathons
    SET outcome_notes = 'Formed 4-member CSE team; drafting solution pitch for campus innovation track.'
    WHERE user_id = ? AND hackathon_id = 1 AND COALESCE(outcome_notes, '') = ''
  `).run(userId);
  db.prepare(`
    UPDATE saved_hackathons
    SET outcome_notes = 'Reviewing Round 1 DSA & SQL practice problems before registration closes.'
    WHERE user_id = ? AND hackathon_id = 2 AND COALESCE(outcome_notes, '') = ''
  `).run(userId);

  // Backfill additional tracked applications
  db.prepare(`
    INSERT OR IGNORE INTO applications (user_id, opportunity_id, status, notes, applied_date)
    VALUES
      (?, 3, 'Applied', 'Submitted GitHub links and API notes on official careers form; awaiting review.', '2026-11-29'),
      (?, 4, 'To review', 'Confirm Semester 3 transcript scan requirement before Jan 30 deadline.', '')
  `).run(userId, userId);

  // Backfill extra notification
  const existingNotif = db
    .prepare(`SELECT id FROM notifications WHERE user_id = ? AND title = 'Application Follow-up Reminder'`)
    .get(userId);
  if (!existingNotif) {
    db.prepare(`
      INSERT INTO notifications (user_id, title, body, category, is_read)
      VALUES (?, 'Application Follow-up Reminder', 'Check your Postman Student Programs application status and attach your updated JDBC repo link to Zoho prep.', 'opportunity', 0)
    `).run(userId);
  }

  // Backfill second mentor conversation
  const existingConv = db
    .prepare(`SELECT id FROM ai_conversations WHERE user_id = ? AND title = 'Summer Internship Portfolio Review'`)
    .get(userId);
  if (!existingConv) {
    const convRes2 = db
      .prepare('INSERT INTO ai_conversations (user_id, title) VALUES (?, ?)')
      .run(userId, 'Summer Internship Portfolio Review');
    const convId2 = Number(convRes2.lastInsertRowid);
    const insertMsg = db.prepare('INSERT INTO ai_messages (conversation_id, user_id, role, content) VALUES (?, ?, ?, ?)');
    insertMsg.run(convId2, userId, 'user', 'Is my CLI Unit Converter plus an in-progress JDBC project enough to start applying?');
    insertMsg.run(
      convId2,
      userId,
      'assistant',
      'Your CLI Unit Converter shows clean syntax and validation, and finishing the **Student Record Management System (JDBC)** will give you a much stronger database-backed project for **Zoho Corp** and **Razorpay** backend intern roles.\n\nBefore marking Zoho as Applied:\n- Push `schema.sql` and a sample terminal output to your `student-record-jdbc` repo.\n- Document how `PreparedStatement` prevents SQL injection in your README.\n- Keep your Postman application tracked while building.'
    );
  }

  db.prepare(`INSERT OR REPLACE INTO admin_config (key, value) VALUES ('demo_seed_version', 'v2')`).run();
}
