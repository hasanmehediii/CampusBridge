import type { Language } from './translations';

export interface DocsSectionContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  toc: { id: string; label: string }[];
  overview: {
    heading: string;
    lead: string;
    studentJourneyTitle: string;
    studentJourney: string[];
    recruiterJourneyTitle: string;
    recruiterJourney: string[];
  };
  architecture: {
    heading: string;
    lead: string;
    diagramTitle: string;
    diagramNodes: { layer: string; title: string; detail: string }[];
    stack: { name: string; value: string; note: string }[];
  };
  modules: {
    heading: string;
    lead: string;
    items: { pkg: string; summary: string }[];
  };
  features: {
    heading: string;
    lead: string;
    cards: { badge: string; title: string; points: string[] }[];
    formulaHeading: string;
    formulaCode: string;
    formulaNote: string;
  };
  future: {
    heading: string;
    lead: string;
    items: { tag: string; title: string; description: string }[];
  };
}

export const docsContent: Record<Language, DocsSectionContent> = {
  en: {
    eyebrow: 'Project Documentation & Architecture',
    title: 'Inside CampusBridge',
    subtitle:
      'Complete system overview, modular monolith architecture, core domain rules, explainable skill matching, and upcoming P1 roadmap — designed for CSE education and fair tech hiring in Bangladesh.',
    toc: [
      { id: 'overview', label: 'Vision & Journeys' },
      { id: 'architecture', label: 'Architecture & Stack' },
      { id: 'modules', label: 'Backend Modules' },
      { id: 'features', label: 'Core Features & Rules' },
      { id: 'future', label: 'Future Plans (P1)' },
    ],
    overview: {
      heading: '1. Product Vision & Two-Sided Journeys',
      lead: 'CampusBridge bridges the university-to-industry skills gap for Computer Science & Engineering students in Bangladesh. Instead of disconnected course catalogs or opaque job boards, it unifies practical learning, deterministic assessments, verified skill evidence, explainable matching, and company recruitment tests.',
      studentJourneyTitle: 'Student Journey',
      studentJourney: [
        'Register account and build private academic profile + PDF CV (up to 5 MB)',
        'Study structured Track → Module → Lesson → Practice flows across 7 core CSE tracks',
        'Complete server-timed platform assessments to earn verified skill levels (0–3)',
        'Inspect explainable job match percentages, missing skills, and track links',
        'Apply once per vacancy with a frozen CV snapshot and take invited company tests',
      ],
      recruiterJourneyTitle: 'Organization & Recruiter Journey',
      recruiterJourney: [
        'Register recruiter account and organization (starts in PENDING status)',
        'Platform admin reviews and approves organization with full audit trail',
        'Publish vacancies specifying weighted required & preferred skill levels and UTC deadline',
        'Review applicants with verified match breakdowns and submitted CV snapshots',
        'Build timed company theory/coding assessments, invite candidates, and update status',
      ],
    },
    architecture: {
      heading: '2. System Architecture & Tech Stack',
      lead: 'Built as a clean Modular Monolith backed by a single PostgreSQL database and a same-origin Nginx reverse-proxy gateway — avoiding unnecessary microservices or paid cloud dependencies while keeping clear domain boundaries.',
      diagramTitle: 'Logical Request & Trust Boundary Flow',
      diagramNodes: [
        {
          layer: 'Client Layer',
          title: 'React 19 + TypeScript + Vite',
          detail: 'Tailwind CSS v4, React Router, TanStack Query, lazy-loaded Monaco / Markdown, EN & বাংলা i18n, Light & Dark theme',
        },
        {
          layer: 'Gateway',
          title: 'Same-Origin Nginx Proxy',
          detail: 'Serves built SPA assets and proxies /api/v1 & /actuator/health to the backend on one origin with HttpOnly session cookies + CSRF',
        },
        {
          layer: 'Core API',
          title: 'Java 21 + Spring Boot Modular Monolith',
          detail: 'Constructor-injected feature packages (controller → service → repository), DTO boundaries, server-side validation, UTC timestamps',
        },
        {
          layer: 'Data & Isolation',
          title: 'PostgreSQL + Flyway · StoragePort · JudgePort',
          detail: 'Versioned Flyway migrations (validate mode), private local CV storage adapter, and an isolated Judge0 boundary (disabled by default unless verified safe)',
        },
      ],
      stack: [
        { name: 'Frontend', value: 'React 19 · TypeScript · Vite · Tailwind CSS v4', note: 'Strict TS, typed API client, Vitest + Playwright' },
        { name: 'Backend', value: 'Java 21 · Spring Boot · Spring Security · JPA', note: 'BCrypt, HTTP session cookies, CSRF protection, rate limiter' },
        { name: 'Database', value: 'PostgreSQL 17 + Flyway Migrations', note: 'UUID keys, UTC Instant timestamps, explicit constraints & indexes' },
        { name: 'Private Files', value: 'StoragePort → LocalFileStorage', note: 'PDF magic-byte & 5 MB checks, randomized storage keys, authorized downloads' },
        { name: 'Code Execution', value: 'JudgePort (Disabled / Isolated Mode)', note: 'Never runs untrusted student code in API process or Runtime.exec' },
        { name: 'Deployment', value: 'Docker Compose (db, api, gateway)', note: 'Free local baseline with backup/restore scripts & synthetic demo seed' },
      ],
    },
    modules: {
      heading: '3. Modular Monolith Package Layout',
      lead: 'Controllers never reach across another module’s repositories directly; cross-module collaboration flows through explicit service contracts inside com.campusbridge.',
      items: [
        { pkg: 'identity', summary: 'User accounts, BCrypt login, session rotation, rate limiting, student/recruiter registration, admin bootstrap.' },
        { pkg: 'profile', summary: 'Private student academic details, self-declared vs. verified skills, private PDF CV storage & authorized download.' },
        { pkg: 'organization', summary: 'Company profiles, org membership verification, PENDING/APPROVED/REJECTED/SUSPENDED lifecycle.' },
        { pkg: 'learning', summary: 'Skill catalog, 7 CSE tracks, ordered modules, sanitized Markdown lessons, and persistent progress tracking.' },
        { pkg: 'practice', summary: 'Practice MCQs with explanations, coding prompts, and labeled SQL output-prediction theory exercises.' },
        { pkg: 'assessment', summary: 'Immutable published test versions, server-UTC timers, deterministic grading, and verified evidence policy.' },
        { pkg: 'judge', summary: 'Submission queue, output normalization, and JudgePort abstraction isolating any arbitrary code execution.' },
        { pkg: 'recruitment', summary: 'Job CRUD, publish & deadline enforcement, unique applications, CV snapshots, and status transitions.' },
        { pkg: 'matching', summary: 'Explainable weighted skill-match scoring with matched/missing breakdown and track recommendations.' },
        { pkg: 'admin', summary: 'Organization approval workflows, audit_events logging, and synthetic demo seed runner.' },
        { pkg: 'common', summary: 'Standard ApiError shape, GlobalExceptionHandler, RequestIdFilter, PageResponse, StoragePort.' },
      ],
    },
    features: {
      heading: '4. Core MVP Features & Non-Negotiable Rules',
      lead: 'Security, deterministic evaluation, and fairness are enforced at the service and database layers — never trusted from client payloads.',
      cards: [
        {
          badge: 'Access & Security',
          title: 'Strict Role & Cross-Org Isolation',
          points: [
            'Roles STUDENT, RECRUITER, and ADMIN; recruiter endpoints verify org membership on every call',
            'Session cookies + X-CSRF-TOKEN protection; zero auth tokens stored in localStorage',
            'Cross-organization reads/writes fail with 404/403; never allow self-registration as ADMIN',
          ],
        },
        {
          badge: 'Curriculum',
          title: '7 Core CSE Learning Tracks',
          points: [
            'Programming Fundamentals, DSA, SQL & Databases, Networking, Operating Systems, AI/ML Theory, Backend Design',
            'Sanitized Markdown lessons drop raw HTML; lesson completion is tracked independently from mastery',
            'SQL exercises run as safe theory predictions without ever executing arbitrary queries against the app DB',
          ],
        },
        {
          badge: 'Assessments',
          title: 'Deterministic Grading & Evidence',
          points: [
            'Published assessments freeze question versions, weights, duration, and pass thresholds',
            'Server enforces UTC deadlines and idempotent submission; hidden test cases and keys are never exposed',
            'Only passed platform assessments raise verified skill level (GREATEST upsert); company tests stay private',
          ],
        },
        {
          badge: 'Privacy & Hiring',
          title: 'Private CVs & Fair Applications',
          points: [
            'PDF-only CVs up to 5 MB (max 5 per student) stored privately; recruiters see a CV only on application',
            'Unique constraint prevents duplicate applications; students can apply regardless of match threshold',
            'Application status lifecycle: APPLIED → INVITED → ASSESSED → SHORTLISTED → OFFERED/REJECTED / WITHDRAWN',
          ],
        },
      ],
      formulaHeading: 'Explainable Deterministic Match Formula',
      formulaCode:
        'contribution = min(verifiedLevel / requiredLevel, 1)\nmatchPercent = round(100 * sum(weight * contribution) / sum(weight))\n// Required skill weight = 2 · Preferred skill weight = 1\n// CGPA, age, gender, and university prestige are NEVER used.',
      formulaNote:
        'Self-declared skills are displayed separately and never inflate match scores. When a job has no listed skills, matching is marked unavailable rather than 100%.',
    },
    future: {
      heading: '5. Future Plans & P1 Roadmap',
      lead: 'Planned enhancements deferred until the P0 end-to-end learning, verification, and recruitment slice is completely hardened.',
      items: [
        {
          tag: 'Execution Sandbox',
          title: 'Isolated Multi-Language Code Judge',
          description:
            'Deploy a patched, network-isolated Judge0 CE worker on a separate disposable host for Python 3, Java, and C++ with strict CPU, wall-time, memory, and output limits.',
        },
        {
          tag: 'Database Lab',
          title: 'Read-Only Fixture SQL Runner',
          description:
            'Add a dedicated read-only SQLite/PostgreSQL fixture runner isolated from the application database with single-SELECT parsing, row limits, and statement timeouts.',
        },
        {
          tag: 'Career Tools',
          title: 'CV Parsing & Adaptive Track Guidance',
          description:
            'Suggest missing skills and personalized practice playlists from target roles, alongside optional structured CV metadata extraction.',
        },
        {
          tag: 'Collaboration',
          title: 'Peer Mentoring & Discussion Threads',
          description:
            'Connect senior CSE students and alumni mentors with learners inside track modules for code reviews and interview prep.',
        },
        {
          tag: 'Recruitment Suite',
          title: 'Interview Scheduling & Notifications',
          description:
            'Built-in interview slot booking, email/in-app status alerts, manual rubric grading for open-ended system design prompts, and CSV/PDF reports.',
        },
        {
          tag: 'Platform Insights',
          title: 'Admin Audit Search & Cohort Analytics',
          description:
            'Searchable audit log explorer, question-bank authoring UI, and anonymized university skill-readiness trends.',
        },
      ],
    },
  },
  bn: {
    eyebrow: 'প্রজেক্ট ডকুমেন্টেশন ও সিস্টেম আর্কিটেকচার',
    title: 'CampusBridge বিস্তারিত ও আর্কিটেকচার',
    subtitle:
      'সম্পূর্ণ সিস্টেম পরিচিতি, মডুলার মনোলিথ আর্কিটেকচার, ডোমেইন নীতিমালা, ব্যাখ্যাযোগ্য দক্ষতা ম্যাচিং এবং ভবিষ্যৎ P1 পরিকল্পনা—বাংলাদেশের সিএসই শিক্ষা ও ন্যায্য প্রযুক্তি নিয়োগের জন্য নির্মিত।',
    toc: [
      { id: 'overview', label: 'ভিশন ও কার্যপ্রবাহ' },
      { id: 'architecture', label: 'আর্কিটেকচার ও স্ট্যাক' },
      { id: 'modules', label: 'ব্যাকএন্ড মডিউল' },
      { id: 'features', label: 'মূল ফিচার ও নিয়মাবলি' },
      { id: 'future', label: 'ভবিষ্যৎ পরিকল্পনা (P1)' },
    ],
    overview: {
      heading: '১. প্রজেক্টের লক্ষ্য ও দ্বিমুখী যাত্রা',
      lead: 'CampusBridge বাংলাদেশের সিএসই শিক্ষার্থীদের বিশ্ববিদ্যালয়ের পড়াশোনা ও বাস্তব সফটওয়্যার ইন্ডাস্ট্রির মধ্যকার দক্ষতার ব্যবধান দূর করে। আলাদা কোর্স বা সাধারণ জব বোর্ডের বদলে এটি শেখা, অনুশীলন, যাচাইকৃত অ্যাসেসমেন্ট, ব্যাখ্যাযোগ্য জব ম্যাচিং এবং কোম্পানির নিয়োগ পরীক্ষাকে এক প্ল্যাটফর্মে যুক্ত করে।',
      studentJourneyTitle: 'শিক্ষার্থীর যাত্রা',
      studentJourney: [
        'অ্যাকাউন্ট খুলে ব্যক্তিগত একাডেমিক প্রোফাইল ও PDF সিভি (সর্বোচ্চ ৫ মেগাবাইট) সংরক্ষণ',
        '৭টি মূল সিএসই ট্র্যাকে ট্র্যাক → মডিউল → পাঠ → অনুশীলন ধাপে পড়াশোনা',
        'সার্ভার-নিয়ন্ত্রিত সময়বদ্ধ পরীক্ষায় অংশ নিয়ে যাচাইকৃত দক্ষতার স্তর (০–৩) অর্জন',
        'প্রতিটি চাকরিতে ব্যাখ্যাযোগ্য ম্যাচ শতাংশ, ঘাটতি দক্ষতা ও সংশ্লিষ্ট ট্র্যাকের নির্দেশনা দেখা',
        'প্রতিটি চাকরিতে একবার আবেদন (সিভি স্ন্যাপশটসহ) এবং কোম্পানির আমন্ত্রিত পরীক্ষায় অংশগ্রহণ',
      ],
      recruiterJourneyTitle: 'প্রতিষ্ঠান ও রিক্রুটারের যাত্রা',
      recruiterJourney: [
        'রিক্রুটার অ্যাকাউন্ট ও প্রতিষ্ঠান নিবন্ধন (প্রাথমিকভাবে PENDING অবস্থায় থাকে)',
        'অ্যাডমিনের যাচাই ও অনুমোদনের পর অডিট লগসহ প্রতিষ্ঠান সক্রিয় হওয়া',
        'আবশ্যক ও অগ্রাধিকার দক্ষতার স্তর এবং UTC সময়সীমা নির্ধারণ করে চাকরি প্রকাশ',
        'আবেদনকারীর যাচাইকৃত ম্যাচ বিশ্লেষণ ও আবেদনে সংযুক্ত সিভি পর্যালোচনা',
        'সময়নির্ভর কোম্পানি থিওরি/কোডিং পরীক্ষা তৈরি, প্রার্থী আমন্ত্রণ এবং আবেদন স্ট্যাটাস আপডেট',
      ],
    },
    architecture: {
      heading: '২. সিস্টেম আর্কিটেকচার ও প্রযুক্তি স্ট্যাক',
      lead: 'অপ্রয়োজনীয় মাইক্রোসার্ভিস বা পেইড ক্লাউড নির্ভরতা এড়িয়ে একটি সুসংগঠিত মডুলার মনোলিথ, একক PostgreSQL ডেটাবেস এবং সেম-অরিজিন Nginx রিভার্স-প্রক্সি গেটওয়ে দিয়ে নির্মিত।',
      diagramTitle: 'রিকোয়েস্ট প্রবাহ ও নিরাপত্তা সীমানা',
      diagramNodes: [
        {
          layer: 'ক্লায়েন্ট স্তর',
          title: 'React 19 + TypeScript + Vite',
          detail: 'Tailwind CSS v4, React Router, TanStack Query, লেজি-লোডেড Markdown/Monaco, বাংলা ও ইংরেজি ভাষা, লাইট ও ডার্ক মোড',
        },
        {
          layer: 'গেটওয়ে',
          title: 'সেম-অরিজিন Nginx প্রক্সি',
          detail: 'SPA অ্যাসেট পরিবেশন এবং একই অরিজিনে /api/v1 ও /actuator/health প্রক্সি; HttpOnly সেশন কুকি + CSRF সুরক্ষা',
        },
        {
          layer: 'মূল এপিআই',
          title: 'Java 21 + Spring Boot মডুলার মনোলিথ',
          detail: 'কনস্ট্রাক্টর-ইনজেক্টেড ফিচার প্যাকেজ (controller → service → repository), DTO সীমানা, সার্ভার-সাইড ভ্যালিডেশন ও UTC সময়',
        },
        {
          layer: 'ডেটা ও আইসোলেশন',
          title: 'PostgreSQL + Flyway · StoragePort · JudgePort',
          detail: 'Flyway মাইগ্রেশন (validate মোড), ব্যক্তিগত লোকাল সিভি স্টোরেজ অ্যাডাপ্টার এবং পৃথক নিরাপদ Judge0 সীমানা',
        },
      ],
      stack: [
        { name: 'ফ্রন্টএন্ড', value: 'React 19 · TypeScript · Vite · Tailwind CSS v4', note: 'Strict TS, টাইপড এপিআই ক্লায়েন্ট, Vitest ও Playwright' },
        { name: 'ব্যাকএন্ড', value: 'Java 21 · Spring Boot · Spring Security · JPA', note: 'BCrypt, HTTP সেশন কুকি, CSRF সুরক্ষা, লগইন রেট-লিমিটার' },
        { name: 'ডেটাবেস', value: 'PostgreSQL 17 + Flyway মাইগ্রেশন', note: 'UUID প্রাইমারি কী, UTC Instant সময়, সুস্পষ্ট কনস্ট্রেইন্ট ও ইনডেক্স' },
        { name: 'ব্যক্তিগত ফাইল', value: 'StoragePort → LocalFileStorage', note: 'PDF সিগনেচার ও ৫ মেগাবাইট যাচাই, র‍্যান্ডম স্টোরেজ কী, অনুমোদিত ডাউনলোড' },
        { name: 'কোড এক্সিকিউশন', value: 'JudgePort (ডিসেবলড / আইসোলেটেড মোড)', note: 'কখনোই মূল API কন্টেইনার বা Runtime.exec-এ অনিরাপদ কোড চালানো হয় না' },
        { name: 'ডিপ্লয়মেন্ট', value: 'Docker Compose (db, api, gateway)', note: 'বিনামূল্যে লোকাল স্টার্টআপ, ব্যাকআপ/রিস্টোর স্ক্রিপ্ট ও সিন্থেটিক ডেমো সিড' },
      ],
    },
    modules: {
      heading: '৩. মডুলার মনোলিথ প্যাকেজ কাঠামো',
      lead: 'কোনো কন্ট্রোলার অন্য মডিউলের রিপোজিটরিতে সরাসরি প্রবেশ করে না; com.campusbridge-এর ভেতরে সব আন্তঃমডিউল যোগাযোগ স্পষ্ট সার্ভিস কন্ট্র্যাক্টের মাধ্যমে হয়।',
      items: [
        { pkg: 'identity', summary: 'ব্যবহারকারী অ্যাকাউন্ট, BCrypt লগইন, সেশন রোটেশন, রেট লিমিট, শিক্ষার্থী/রিক্রুটার নিবন্ধন ও অ্যাডমিন বুটস্ট্র্যাপ।' },
        { pkg: 'profile', summary: 'শিক্ষার্থীর গোপন একাডেমিক তথ্য, স্ব-ঘোষিত বনাম যাচাইকৃত দক্ষতা, ব্যক্তিগত PDF সিভি সংরক্ষণ ও ডাউনলোড।' },
        { pkg: 'organization', summary: 'প্রতিষ্ঠানের প্রোফাইল, মেম্বারশিপ যাচাই এবং PENDING/APPROVED/REJECTED/SUSPENDED জীবনচক্র।' },
        { pkg: 'learning', summary: 'দক্ষতা ক্যাটালগ, ৭টি সিএসই ট্র্যাক, মডিউল, স্যানিটাইজড Markdown পাঠ এবং পাঠের অগ্রগতি সংরক্ষণ।' },
        { pkg: 'practice', summary: 'ব্যাখ্যাসহ অনুশীলন MCQ, কোডিং প্রম্পট এবং লেবেলযুক্ত SQL আউটপুট-প্রেডিকশন থিওরি অনুশীলন।' },
        { pkg: 'assessment', summary: 'অপরিবর্তনীয় পরীক্ষার সংস্করণ, সার্ভার-UTC টাইমার, নির্ভুল গ্রেডিং এবং যাচাইকৃত প্রমাণ নীতিমালা।' },
        { pkg: 'judge', summary: 'সাবমিশন কিউ, আউটপুট নরমালাইজেশন এবং JudgePort অ্যাবস্ট্রাকশন (নিরাপদ কোড আইসোলেশনের জন্য)।' },
        { pkg: 'recruitment', summary: 'চাকরি CRUD, প্রকাশ ও সময়সীমা যাচাই, একক আবেদন, সিভি স্ন্যাপশট এবং স্ট্যাটাস পরিবর্তন।' },
        { pkg: 'matching', summary: 'ওয়েটেড যাচাইকৃত-দক্ষতা ম্যাচ স্কোর, ঘাটতি দক্ষতা বিশ্লেষণ ও লার্নিং ট্র্যাক পরামর্শ।' },
        { pkg: 'admin', summary: 'প্রতিষ্ঠান অনুমোদন প্রক্রিয়া, audit_events লগিং এবং সিন্থেটিক ডেমো সিড রানার।' },
        { pkg: 'common', summary: 'স্ট্যান্ডার্ড ApiError কাঠামো, GlobalExceptionHandler, RequestIdFilter, PageResponse, StoragePort।' },
      ],
    },
    features: {
      heading: '৪. মূল MVP ফিচার ও অপরিবর্তনীয় নীতিমালা',
      lead: 'নিরাপত্তা, নির্ভুল মূল্যায়ন এবং ন্যায্যতা সরাসরি সার্ভিস ও ডেটাবেস স্তরে নিশ্চিত করা হয়—ক্লায়েন্টের পাঠানো রোল বা স্কোরে কখনোই ভরসা করা হয় না।',
      cards: [
        {
          badge: 'নিরাপত্তা ও প্রবেশাধিকার',
          title: 'রোল ও ক্রস-অর্গানাইজেশন আইসোলেশন',
          points: [
            'STUDENT, RECRUITER ও ADMIN রোল; প্রতিটি রিক্রুটার অনুরোধে প্রতিষ্ঠান সদস্যপদ যাচাই করা হয়',
            'সেশন কুকি + X-CSRF-TOKEN সুরক্ষা; localStorage-এ কখনোই অথ টোকেন রাখা হয় না',
            'ভিন্ন প্রতিষ্ঠানের ডেটা দেখা বা পরিবর্তন সর্বদা ব্যর্থ হয়; নিজে থেকে ADMIN নিবন্ধন সম্ভব নয়',
          ],
        },
        {
          badge: 'কারিকুলাম',
          title: '৭টি মূল সিএসই লার্নিং ট্র্যাক',
          points: [
            'Programming Fundamentals, DSA, SQL ও ডেটাবেস, নেটওয়ার্কিং, অপারেটিং সিস্টেমস, AI/ML থিওরি ও ব্যাকএন্ড ডিজাইন',
            'স্যানিটাইজড Markdown পাঠে কাঁচা HTML বাদ দেওয়া হয়; পাঠ শেষ করা মানেই যাচাইকৃত দক্ষতা নয়',
            'SQL অনুশীলন নিরাপদ থিওরি হিসেবে চলে—মূল অ্যাপ ডেটাবেসে কোনো কোয়েরি চালানো হয় না',
          ],
        },
        {
          badge: 'অ্যাসেসমেন্ট',
          title: 'নির্ভুল গ্রেডিং ও যাচাইকৃত প্রমাণ',
          points: [
            'প্রকাশিত পরীক্ষায় প্রশ্ন, নম্বর, সময় ও পাস মার্ক অপরিবর্তনীয়ভাবে সংরক্ষিত থাকে',
            'সার্ভার UTC সময়সীমা ও আইডেমপোটেন্ট সাবমিশন নিয়ন্ত্রণ করে; গোপন টেস্ট কেস বা উত্তরপত্র কখনোই পাঠানো হয় না',
            'কেবল উত্তীর্ণ প্ল্যাটফর্ম পরীক্ষাই যাচাইকৃত দক্ষতার স্তর বাড়ায় (GREATEST upsert); কোম্পানি পরীক্ষা ব্যক্তিগত থাকে',
          ],
        },
        {
          badge: 'গোপনীয়তা ও নিয়োগ',
          title: 'সুরক্ষিত সিভি ও ন্যায্য আবেদন',
          points: [
            'সর্বোচ্চ ৫ মেগাবাইট PDF সিভি (প্রতি শিক্ষার্থীর সর্বোচ্চ ৫টি); কেবল আবেদন করলেই রিক্রুটার সিভি দেখতে পান',
            'একই চাকরিতে একাধিক আবেদন প্রতিরোধ; ম্যাচ স্কোর কম হলেও শিক্ষার্থী আবেদন করতে পারেন',
            'আবেদন ধাপ: APPLIED → INVITED → ASSESSED → SHORTLISTED → OFFERED/REJECTED / WITHDRAWN',
          ],
        },
      ],
      formulaHeading: 'ব্যাখ্যাযোগ্য ম্যাচিং সূত্র (Deterministic)',
      formulaCode:
        'contribution = min(verifiedLevel / requiredLevel, 1)\nmatchPercent = round(100 * sum(weight * contribution) / sum(weight))\n// আবশ্যক দক্ষতা গুরুত্ব = ২ · অগ্রাধিকার দক্ষতা গুরুত্ব = ১\n// সিজিপিএ, বয়স, লিঙ্গ বা বিশ্ববিদ্যালয়ের নাম কখনোই ব্যবহৃত হয় না।',
      formulaNote:
        'স্ব-ঘোষিত দক্ষতা আলাদাভাবে দেখানো হয় এবং ম্যাচ স্কোর বাড়ায় না। কোনো চাকরিতে দক্ষতা নির্ধারিত না থাকলে ম্যাচ ১০০% না দেখিয়ে অনুপলব্ধ হিসেবে দেখানো হয়।',
    },
    future: {
      heading: '৫. ভবিষ্যৎ পরিকল্পনা ও P1 রোডম্যাপ',
      lead: 'P0 এন্ড-টু-এন্ড শিক্ষা, দক্ষতা যাচাই ও নিয়োগ প্রবাহ সম্পূর্ণ নিশ্চিত হওয়ার পর পরবর্তী ধাপে যে সক্ষমতাগুলো যুক্ত হবে:',
      items: [
        {
          tag: 'কোড স্যান্ডবক্স',
          title: 'আইসোলেটেড মাল্টি-ল্যাঙ্গুয়েজ কোড জাজ',
          description:
            'আলাদা ডিসপোজেবল হোস্টে নেটওয়ার্ক-বিচ্ছিন্ন ও প্যাচড Judge0 CE চালিয়ে Python 3, Java এবং C++ কোড নিরাপদ CPU, মেমোরি ও সময়সীমায় চালানো।',
        },
        {
          tag: 'ডেটাবেস ল্যাব',
          title: 'রিড-অনলি ফিক্সচার SQL রানার',
          description:
            'মূল ডেটাবেস থেকে সম্পূর্ণ আলাদা রিড-অনলি SQLite/PostgreSQL ফিক্সচারে একক-SELECT, রো লিমিট ও স্টেটমেন্ট টাইমআউটসহ নিরাপদ কোয়েরি অনুশীলন।',
        },
        {
          tag: 'ক্যারিয়ার সহায়তা',
          title: 'সিভি পার্সিং ও অ্যাডাপ্টিভ ট্র্যাক পরামর্শ',
          description:
            'লক্ষ্য চাকরির সাথে তুলনা করে ঘাটতি দক্ষতা অনুযায়ী ব্যক্তিগত অনুশীলন তালিকা এবং ঐচ্ছিক সিভি মেটাডাটা বিশ্লেষণ।',
        },
        {
          tag: 'সহযোগিতা',
          title: 'পিয়ার মেন্টরিং ও আলোচনা থ্রেড',
          description:
            'সিনিয়র সিএসই শিক্ষার্থী ও অ্যালামনাই মেন্টরদের সাথে শিক্ষার্থীদের কোড রিভিউ ও ইন্টারভিউ প্রস্তুতির সংযোগ।',
        },
        {
          tag: 'রিক্রুটমেন্ট স্যুট',
          title: 'ইন্টারভিউ শিডিউলিং ও নোটিফিকেশন',
          description:
            'বিল্ট-ইন ইন্টারভিউ স্লট বুকিং, ইমেইল/অ্যাপ নোটিফিকেশন, ওপেন-এন্ডেড সিস্টেম ডিজাইন প্রশ্নের ম্যানুয়াল রুব্রিক মূল্যায়ন ও রিপোর্ট।',
        },
        {
          tag: 'অ্যানালিটিক্স',
          title: 'অ্যাডমিন অডিট সার্চ ও কোহর্ট বিশ্লেষণ',
          description:
            'অনুসন্ধানযোগ্য অডিট লগ, প্রশ্নব্যাংক সম্পাদনা ইন্টারফেস এবং বেনামী দক্ষতা-প্রস্তুতি পরিসংখ্যান।',
        },
      ],
    },
  },
};
