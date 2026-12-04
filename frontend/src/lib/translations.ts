export type Language = 'en' | 'bn';

export interface TranslationTree {
  common: {
    brand: string;
    skipToContent: string;
    loading: string;
    tryAgain: string;
    save: string;
    saving: string;
    saved: string;
    delete: string;
    previous: string;
    next: string;
    signIn: string;
    signingIn: string;
    register: string;
    signOut: string;
    backToHome: string;
    checkFields: string;
    unknownError: string;
    networkError: string;
    unauthenticatedError: string;
    forbiddenError: string;
    notFoundError: string;
    serverError: string;
    requestFailed: string;
    roles: {
      STUDENT: string;
      RECRUITER: string;
      ADMIN: string;
    };
    orgStatuses: {
      PENDING: string;
      APPROVED: string;
      REJECTED: string;
      SUSPENDED: string;
    };
    skillLevels: [string, string, string, string];
  };
  nav: {
    mainLabel: string;
    tracks: string;
    workflow: string;
    matching: string;
    docs: string;
    dashboard: string;
    learn: string;
    practice: string;
    skills: string;
    jobs: string;
    applications: string;
    tests: string;
    profile: string;
    organization: string;
    organizations: string;
    switchToDark: string;
    switchToLight: string;
    themeLightLabel: string;
    themeDarkLabel: string;
    switchLanguage: string;
    openMenu: string;
    closeMenu: string;
  };
  footer: {
    tagline: string;
    platformHeading: string;
    tracksHeading: string;
    trustHeading: string;
    homeLink: string;
    workflowLink: string;
    matchingLink: string;
    docsLink: string;
    learnLink: string;
    studentSignUp: string;
    recruiterSignUp: string;
    signInLink: string;
    privacyNote: string;
    biasFreeNote: string;
    utcNote: string;
    copyright: string;
    marketBadge: string;
    trackNames: [string, string, string, string, string, string, string];
  };
  landing: {
    eyebrow: string;
    heroBrand: string;
    heroHeadline: string;
    heroSubtitle: string;
    ctaPrimarySignedOut: string;
    ctaSecondarySignedOut: string;
    ctaPrimarySignedIn: string;
    ctaSecondarySignedIn: string;
    healthChecking: string;
    healthConnected: string;
    healthUnavailable: string;
    heroFloatingPill: string;
    heroVisualLabel: string;
    heroVisualHint: string;
    heroTrackPill: string;
    heroQuickSteps: [
      { num: string; title: string; subtitle: string },
      { num: string; title: string; subtitle: string },
      { num: string; title: string; subtitle: string },
    ];
    previewBadge: string;
    previewTitle: string;
    previewSubtitle: string;
    previewSteps: [string, string, string, string];
    previewSampleLabel: string;
    previewSampleRole: string;
    previewSampleScoreLabel: string;
    previewSampleBreakdown: [
      { skill: string; req: string; verified: string; weight: string },
      { skill: string; req: string; verified: string; weight: string },
      { skill: string; req: string; verified: string; weight: string },
    ];
    previewNote: string;
    workflowEyebrow: string;
    workflowTitle: string;
    workflowSubtitle: string;
    studentCard: {
      badge: string;
      title: string;
      description: string;
      points: [string, string, string, string];
      cta: string;
    };
    recruiterCard: {
      badge: string;
      title: string;
      description: string;
      points: [string, string, string, string];
      cta: string;
    };
    tracksEyebrow: string;
    tracksTitle: string;
    tracksSubtitle: string;
    trackExplore: string;
    trackAllTitle: string;
    trackAllBody: string;
    tracks: [
      { slug: string; title: string; topics: string; tag: string },
      { slug: string; title: string; topics: string; tag: string },
      { slug: string; title: string; topics: string; tag: string },
      { slug: string; title: string; topics: string; tag: string },
      { slug: string; title: string; topics: string; tag: string },
      { slug: string; title: string; topics: string; tag: string },
      { slug: string; title: string; topics: string; tag: string },
    ];
    matchingEyebrow: string;
    matchingTitle: string;
    matchingSubtitle: string;
    pillars: [
      { title: string; description: string },
      { title: string; description: string },
      { title: string; description: string },
      { title: string; description: string },
    ];
    ctaBannerTitle: string;
    ctaBannerSubtitle: string;
    ctaBannerStudent: string;
    ctaBannerRecruiter: string;
  };
  auth: {
    sideEyebrow: string;
    sideTitle: string;
    sideSubtitle: string;
    sidePoints: [string, string, string];
    loginTitle: string;
    loginSubtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    toggleVisibility: string;
    noAccountPrompt: string;
    createAccountLink: string;
    registerTitle: string;
    registerSubtitle: string;
    accountTypeLabel: string;
    studentType: string;
    studentTypeDesc: string;
    recruiterType: string;
    recruiterTypeDesc: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    passwordHint: string;
    passwordStrengthLabel: string;
    passwordStrengthShort: string;
    passwordStrengthReady: string;
    orgNameLabel: string;
    orgNamePlaceholder: string;
    orgWebsiteLabel: string;
    orgDescriptionLabel: string;
    orgDescriptionPlaceholder: string;
    orgApprovalNotice: string;
    createAccountBtn: string;
    creatingAccountBtn: string;
    alreadyRegisteredPrompt: string;
    signInLink: string;
  };
  profile: {
    title: string;
    loadingProfile: string;
    academicHeading: string;
    educationHeading: string;
    linksHeading: string;
    fullName: string;
    university: string;
    degree: string;
    department: string;
    semester: string;
    graduationYear: string;
    cgpa: string;
    cgpaHint: string;
    githubUrl: string;
    portfolioUrl: string;
    bio: string;
    saveProfile: string;
    cvsHeading: string;
    cvsHint: string;
    cvPrivacy: string;
    uploadCv: string;
    uploadingCv: string;
    loadingCvs: string;
    noCvTitle: string;
    noCvBody: string;
    uploadedPrefix: string;
    confirmDeleteCv: string;
    skillsHeading: string;
    skillLevelsLink: string;
    skillsSubtitle: string;
    loadingSkills: string;
    noSkillsTitle: string;
    noSkillsBody: string;
    colVerified: string;
    colDeclared: string;
    editDeclaredBtn: string;
    declaredHeading: string;
    declaredSubtitle: string;
    loadingCatalog: string;
    emptyCatalogTitle: string;
    emptyCatalogBody: string;
    levelAriaSuffix: string;
    notDeclaredOption: string;
    maxDeclaredError: string;
    saveSkills: string;
    closeBtn: string;
  };
  recruiter: {
    noOrgTitle: string;
    loadingOrg: string;
    statusText: {
      PENDING: string;
      APPROVED: string;
      REJECTED: string;
      SUSPENDED: string;
    };
    detailsHeading: string;
    nameLabel: string;
    websiteLabel: string;
    descriptionLabel: string;
  };
  admin: {
    title: string;
    subtitle: string;
    statusTabLabel: string;
    loadingOrgs: string;
    emptyPrefix: string;
    emptySuffix: string;
    registeredPrefix: string;
    paginationLabel: string;
    pageBadge: string;
    actions: {
      Approve: string;
      Reject: string;
      Suspend: string;
      Reinstate: string;
    };
  };
  learning: {
    eyebrow: string;
    title: string;
    subtitle: string;
    tracksLabel: string;
    loadingTracks: string;
    noTracksTitle: string;
    noTracksBody: string;
    lessonsCount: string;
    completedLabel: string;
    startTrack: string;
    continueTrack: string;
    reviewTrack: string;
    allTracks: string;
    loadingTrack: string;
    yourProgress: string;
    lessonsComplete: string;
    noLessonsTitle: string;
    modulePrefix: string;
    completedSr: string;
    minShort: string;
    loadingLesson: string;
    breadcrumbLabel: string;
    minRead: string;
    previousLesson: string;
    nextLesson: string;
    backToTrack: string;
    lessonCompletionLabel: string;
    completedPrompt: string;
    finishedPrompt: string;
    completionNote: string;
    markIncomplete: string;
    markComplete: string;
    notSavedPrefix: string;
    practiceSkillLink: string;
    studentOnlyProgress: string;
  };
  guards: {
    checkingSession: string;
    noAccessTitle: string;
    noAccessBody: string;
    notFoundTitle: string;
    notFoundBody: string;
  };
}

export const translations: Record<Language, TranslationTree> = {
  en: {
    common: {
      brand: 'CampusBridge',
      skipToContent: 'Skip to content',
      loading: 'Loading…',
      tryAgain: 'Try again',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved',
      delete: 'Delete',
      previous: 'Previous',
      next: 'Next',
      signIn: 'Sign in',
      signingIn: 'Signing in…',
      register: 'Register',
      signOut: 'Sign out',
      backToHome: 'Go to the home page',
      checkFields: 'Check the highlighted fields.',
      unknownError: 'Something went wrong. Try again.',
      networkError: 'CampusBridge cannot be reached. Check your connection and try again.',
      unauthenticatedError: 'Please sign in to continue.',
      forbiddenError: 'You do not have access to this.',
      notFoundError: 'This could not be found. It may have been moved or unpublished.',
      serverError: 'CampusBridge is temporarily unavailable. Try again in a moment.',
      requestFailed: 'The request could not be completed.',
      roles: {
        STUDENT: 'Student',
        RECRUITER: 'Recruiter',
        ADMIN: 'Admin',
      },
      orgStatuses: {
        PENDING: 'Pending',
        APPROVED: 'Approved',
        REJECTED: 'Rejected',
        SUSPENDED: 'Suspended',
      },
      skillLevels: ['None', 'Beginner', 'Intermediate', 'Advanced'],
    },
    nav: {
      mainLabel: 'Main',
      tracks: 'Tracks',
      workflow: 'How it works',
      matching: 'Skill matching',
      docs: 'Docs',
      dashboard: 'Dashboard',
      learn: 'Learn',
      practice: 'Practice',
      skills: 'Skills',
      jobs: 'Jobs',
      applications: 'Applications',
      tests: 'Tests',
      profile: 'Profile',
      organization: 'Organization',
      organizations: 'Organizations',
      switchToDark: 'Switch to dark mode',
      switchToLight: 'Switch to light mode',
      themeLightLabel: 'Light',
      themeDarkLabel: 'Dark',
      switchLanguage: 'বাংলায় দেখুন (Switch to Bangla)',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    footer: {
      tagline:
        'Bridging university CSE foundations and real software engineering careers in Bangladesh through structured learning, verified skill evidence, and transparent recruitment.',
      platformHeading: 'Platform',
      tracksHeading: 'Core Tracks',
      trustHeading: 'Account & Trust',
      homeLink: 'Home',
      workflowLink: 'How it works',
      matchingLink: 'Explainable matching',
      docsLink: 'Architecture & Docs',
      learnLink: 'Learning tracks',
      studentSignUp: 'Student registration',
      recruiterSignUp: 'Recruiter registration',
      signInLink: 'Account login',
      privacyNote: 'Private PDF CVs shared only on application',
      biasFreeNote: 'Zero CGPA or university prestige bias in matching',
      utcNote: 'Server-timed assessments with UTC timestamps',
      copyright: '© 2026 CampusBridge. Built for CSE education & hiring.',
      marketBadge: 'Bangladesh CSE Focus · EN / বাংলা',
      trackNames: [
        'Programming Fundamentals',
        'DSA & Problem Solving',
        'SQL & Databases',
        'Computer Networking',
        'Operating Systems',
        'AI / ML Theory',
        'Backend Design & Logic',
      ],
    },
    landing: {
      eyebrow: 'University-to-Industry Career Bridge · Bangladesh',
      heroBrand: 'CampusBridge.',
      heroHeadline: 'Verified CSE Skills.',
      heroSubtitle:
        'One integrated platform where CSE students master core tracks, earn deterministic verified skill levels, see exact job match breakdowns, and complete company assessments.',
      ctaPrimarySignedOut: 'Get started free',
      ctaSecondarySignedOut: 'Sign in',
      ctaPrimarySignedIn: 'Open workspace',
      ctaSecondarySignedIn: 'Explore tracks',
      healthChecking: 'Checking backend connection…',
      healthConnected: 'Backend connected',
      healthUnavailable: 'Backend unavailable',
      heroFloatingPill: 'Verified skills. Fair careers.',
      heroVisualLabel: 'CampusBridge verified skill badge. Drag to spin it, or press Enter to flip it.',
      heroVisualHint: 'Drag to spin · click to flip',
      heroTrackPill: 'Track',
      heroQuickSteps: [
        { num: '01', title: 'Master 7 CSE Tracks', subtitle: 'Structured lessons & practice' },
        { num: '02', title: 'Earn Verified Evidence', subtitle: 'Timed deterministic tests' },
        { num: '03', title: 'Explainable Job Match', subtitle: 'Weighted verified-skill score' },
      ],
      previewBadge: 'Verified Skill Pipeline',
      previewTitle: 'From lesson progress to explainable match',
      previewSubtitle: 'Completion is not mastery — only passed platform tests build verified skill levels.',
      previewSteps: ['7 CSE Tracks', 'Timed Assessments', 'Verified Level 0–3', 'Weighted Match'],
      previewSampleLabel: 'Sample match formula',
      previewSampleRole: 'Junior Backend Intern (Dhaka / Remote)',
      previewSampleScoreLabel: '60% Match',
      previewSampleBreakdown: [
        { skill: 'Java / Backend', req: 'Req L2', verified: 'Verified L2', weight: 'Weight 2' },
        { skill: 'SQL & Databases', req: 'Req L2', verified: 'Verified L1', weight: 'Weight 2' },
        { skill: 'Git / Tooling', req: 'Pref L1', verified: 'Verified L0', weight: 'Weight 1' },
      ],
      previewNote: 'Illustrative formula from system design: required weight 2, preferred weight 1. No CGPA or prestige bias.',
      workflowEyebrow: 'Two-sided workflow',
      workflowTitle: 'Designed for both students and hiring teams',
      workflowSubtitle:
        'No disconnected course videos or black-box resume filters. Every stage connects verified skills to real hiring decisions.',
      studentCard: {
        badge: 'For CSE Students',
        title: 'Build evidence beyond your transcript',
        description: 'Prepare systematically across core CS fundamentals and prove your readiness with deterministic grades.',
        points: [
          'Academic profile with private PDF CV storage (up to 5 MB)',
          '7 structured CSE tracks from Programming to Backend Design',
          'Verified skill levels earned strictly from timed assessments',
          'Clear skill-gap links showing which track improves each job match',
        ],
        cta: 'Create student account',
      },
      recruiterCard: {
        badge: 'For Tech Recruiters',
        title: 'Evaluate applicants on verified fundamentals',
        description: 'Move past unverified claims with admin-approved organizations, CV snapshots, and custom tests.',
        points: [
          'Verified organization onboarding reviewed by platform admins',
          'Job postings with weighted required and preferred skill levels',
          'Explainable candidate match breakdowns and submitted CV access',
          'Timed company theory & coding assessments with private results',
        ],
        cta: 'Register organization',
      },
      tracksEyebrow: 'Curriculum & Practice',
      tracksTitle: 'Seven core CSE tracks built for industry readiness',
      tracksSubtitle:
        'Each track follows a structured Track → Module → Lesson → Practice flow with curated original lessons and exercises.',
      trackExplore: 'Open tracks',
      trackAllTitle: 'Seven tracks, one path',
      trackAllBody: 'Start with any track. Passing a platform test adds verified evidence to your profile.',
      tracks: [
        {
          slug: 'programming',
          title: 'Programming Fundamentals',
          topics: 'Variables, control flow, functions, arrays, debugging & clean code',
          tag: 'Core',
        },
        {
          slug: 'dsa',
          title: 'Data Structures & Algorithms',
          topics: 'Complexity, searching, sorting, stacks, queues, trees & graphs',
          tag: 'Problem Solving',
        },
        {
          slug: 'sql',
          title: 'SQL & Databases',
          topics: 'SELECT, JOIN, GROUP BY, normalization, transactions & indexing',
          tag: 'Data',
        },
        {
          slug: 'networking',
          title: 'Computer Networking',
          topics: 'OSI / TCP-IP, DNS, HTTP, subnetting & routing essentials',
          tag: 'Systems',
        },
        {
          slug: 'os',
          title: 'Operating Systems',
          topics: 'Processes, threads, CPU scheduling, virtual memory & deadlocks',
          tag: 'Systems',
        },
        {
          slug: 'ai-ml',
          title: 'AI / ML Theory',
          topics: 'Search, CSP, supervised learning, evaluation metrics & overfitting',
          tag: 'Intelligence',
        },
        {
          slug: 'backend',
          title: 'Backend Design & Logic',
          topics: 'REST contracts, session security, validation, transactions & caching',
          tag: 'Architecture',
        },
      ],
      matchingEyebrow: 'Transparency & Trust',
      matchingTitle: 'Explainable matching and security by design',
      matchingSubtitle: 'Every rule is deterministic, auditable, and fair for early-career CSE candidates.',
      pillars: [
        {
          title: 'Verified vs. Self-Declared',
          description:
            'Self-declared skills stay clearly separated. Only passed platform assessments elevate your verified skill level.',
        },
        {
          title: 'Zero Demographic Bias',
          description:
            'Matching never uses age, gender, CGPA, or university prestige — only weighted verified skill ratios.',
        },
        {
          title: 'Private Student CVs',
          description:
            'PDF CVs live in private storage with owner-only access until you apply and snapshot a CV to an application.',
        },
        {
          title: 'Server-Controlled Tests',
          description:
            'Immutable assessment versions, UTC server deadlines, hidden answer keys, and deterministic grading.',
        },
      ],
      ctaBannerTitle: 'Ready to bridge campus learning to your next role?',
      ctaBannerSubtitle:
        'Start a student track, upload your CV safely, or register your engineering team for review.',
      ctaBannerStudent: 'Join as Student',
      ctaBannerRecruiter: 'Join as Recruiter',
    },
    auth: {
      sideEyebrow: 'CampusBridge Account',
      sideTitle: 'One unified account for learning, verification, and hiring.',
      sideSubtitle:
        'Secure cookie-based sessions with CSRF protection. Your academic details and uploaded CVs remain strictly private.',
      sidePoints: [
        'Track lesson progress across all 7 CSE fundamentals tracks',
        'Keep private PDF CVs ready for job applications',
        'Recruiters manage verified organizations and candidate tests',
      ],
      loginTitle: 'Sign in',
      loginSubtitle: 'Welcome back. Enter your email and password to continue.',
      emailLabel: 'Email',
      emailPlaceholder: 'you@university.edu.bd',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      toggleVisibility: 'Toggle visibility',
      noAccountPrompt: 'New here?',
      createAccountLink: 'Create an account',
      registerTitle: 'Create an account',
      registerSubtitle: 'Choose your role to get started on CampusBridge.',
      accountTypeLabel: 'Account type',
      studentType: 'Student',
      studentTypeDesc: 'Learn tracks, verify skills & apply',
      recruiterType: 'Recruiter',
      recruiterTypeDesc: 'Hire talent & run assessments',
      fullNameLabel: 'Full name',
      fullNamePlaceholder: 'e.g. Tanvir Ahmed',
      passwordHint: '10 to 72 characters.',
      passwordStrengthLabel: 'Length check:',
      passwordStrengthShort: 'Needs at least 10 characters',
      passwordStrengthReady: 'Meets length requirement',
      orgNameLabel: 'Organization name',
      orgNamePlaceholder: 'e.g. Dhaka Cloud Labs Ltd.',
      orgWebsiteLabel: 'Organization website',
      orgDescriptionLabel: 'About the organization',
      orgDescriptionPlaceholder: 'Briefly describe your engineering team and focus area…',
      orgApprovalNotice: 'An administrator reviews new organizations before they can post jobs or tests.',
      createAccountBtn: 'Create account',
      creatingAccountBtn: 'Creating account…',
      alreadyRegisteredPrompt: 'Already registered?',
      signInLink: 'Sign in',
    },
    profile: {
      title: 'Your profile',
      loadingProfile: 'Loading your profile…',
      academicHeading: 'Profile details',
      educationHeading: 'Education',
      linksHeading: 'Online links',
      fullName: 'Full name',
      university: 'University',
      degree: 'Degree',
      department: 'Department',
      semester: 'Semester',
      graduationYear: 'Graduation year',
      cgpa: 'CGPA',
      cgpaHint: 'Private. Never used in job matching.',
      githubUrl: 'GitHub URL',
      portfolioUrl: 'Portfolio URL',
      bio: 'About you',
      saveProfile: 'Save profile',
      cvsHeading: 'CVs',
      cvsHint: 'Up to 5 PDFs, 5 MB each.',
      cvPrivacy: 'A recruiter can only see the CV you attach to an application for their job.',
      uploadCv: 'Upload CV',
      uploadingCv: 'Uploading…',
      loadingCvs: 'Loading CVs…',
      noCvTitle: 'No CV uploaded yet',
      noCvBody: 'Upload a PDF to attach it when you apply for jobs.',
      uploadedPrefix: 'uploaded',
      confirmDeleteCv: 'Delete',
      skillsHeading: 'Skills',
      skillLevelsLink: 'Skill levels',
      skillsSubtitle: 'Verified skills come from passed platform assessments. Job matching uses these verified levels.',
      loadingSkills: 'Loading skills…',
      noSkillsTitle: 'No skills yet',
      noSkillsBody: 'Pass a platform assessment to earn a verified skill level.',
      colVerified: 'Verified',
      colDeclared: 'Self-declared',
      editDeclaredBtn: 'Edit self-declared skills',
      declaredHeading: 'Self-declared skills',
      declaredSubtitle: 'Tell recruiters what you know. This never changes your verified level.',
      loadingCatalog: 'Loading skill catalog…',
      emptyCatalogTitle: 'Skill catalog is empty',
      emptyCatalogBody: 'No skills have been added to the platform yet.',
      levelAriaSuffix: 'level',
      notDeclaredOption: 'Not declared',
      maxDeclaredError: 'Declare at most {max} skills.',
      saveSkills: 'Save skills',
      closeBtn: 'Close',
    },
    recruiter: {
      noOrgTitle: 'You are not a member of an organization',
      loadingOrg: 'Loading your organization…',
      statusText: {
        PENDING: 'An administrator is reviewing your organization. You can edit its details meanwhile.',
        APPROVED: 'Your organization is approved.',
        REJECTED: 'Your organization was not approved. Contact the CampusBridge administrators.',
        SUSPENDED: 'Your organization is suspended. Jobs and tests are unavailable until it is reinstated.',
      },
      detailsHeading: 'Organization details',
      nameLabel: 'Name',
      websiteLabel: 'Website',
      descriptionLabel: 'Description',
    },
    admin: {
      title: 'Organizations',
      subtitle: 'Approve organizations before their recruiters can publish jobs or tests. Every change is audited.',
      statusTabLabel: 'Status',
      loadingOrgs: 'Loading organizations…',
      emptyPrefix: 'No',
      emptySuffix: 'organizations',
      registeredPrefix: 'Registered',
      paginationLabel: 'Pagination',
      pageBadge: 'Page {page} of {total}',
      actions: {
        Approve: 'Approve',
        Reject: 'Reject',
        Suspend: 'Suspend',
        Reinstate: 'Reinstate',
      },
    },
    learning: {
      eyebrow: 'Learn',
      title: 'Learning tracks',
      subtitle:
        'Work through short lessons at your own pace. Lesson progress is saved to your account. Verified skills come only from passing a track assessment.',
      tracksLabel: 'Tracks',
      loadingTracks: 'Loading tracks…',
      noTracksTitle: 'No tracks are published yet.',
      noTracksBody: 'Check back soon.',
      lessonsCount: '{done} of {total} lessons',
      completedLabel: 'Completed',
      startTrack: 'Start track',
      continueTrack: 'Continue track',
      reviewTrack: 'Review track',
      allTracks: 'All tracks',
      loadingTrack: 'Loading track…',
      yourProgress: 'Your progress',
      lessonsComplete: '{done} of {total} lessons complete',
      noLessonsTitle: 'This track has no lessons yet.',
      modulePrefix: 'Module',
      completedSr: '(completed)',
      minShort: 'min',
      loadingLesson: 'Loading lesson…',
      breadcrumbLabel: 'Breadcrumb',
      minRead: 'min read',
      previousLesson: 'Previous lesson',
      nextLesson: 'Next lesson',
      backToTrack: 'Back to track',
      lessonCompletionLabel: 'Lesson completion',
      completedPrompt: 'You completed this lesson.',
      finishedPrompt: 'Finished reading?',
      completionNote:
        'Completing a lesson saves your progress. It does not verify a skill; pass the track assessment for that.',
      markIncomplete: 'Mark as not complete',
      markComplete: 'Mark as complete',
      notSavedPrefix: 'Your progress was not saved.',
      practiceSkillLink: 'Practice {skill} questions →',
      studentOnlyProgress: 'Lesson progress is saved for student accounts only.',
    },
    guards: {
      checkingSession: 'Checking your session…',
      noAccessTitle: 'No access',
      noAccessBody: 'This page is not available for your account.',
      notFoundTitle: 'Page not found',
      notFoundBody: 'The page you opened does not exist.',
    },
  },
  bn: {
    common: {
      brand: 'CampusBridge',
      skipToContent: 'মূল বিষয়বস্তুতে যান',
      loading: 'লোড হচ্ছে…',
      tryAgain: 'আবার চেষ্টা করুন',
      save: 'সংরক্ষণ করুন',
      saving: 'সংরক্ষণ হচ্ছে…',
      saved: 'সংরক্ষিত হয়েছে',
      delete: 'মুছুন',
      previous: 'পূর্ববর্তী',
      next: 'পরবর্তী',
      signIn: 'সাইন ইন',
      signingIn: 'সাইন ইন হচ্ছে…',
      register: 'নিবন্ধন',
      signOut: 'সাইন আউট',
      backToHome: 'হোম পেজে ফিরে যান',
      checkFields: 'চিহ্নিত ঘরগুলো যাচাই করুন।',
      unknownError: 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।',
      networkError: 'ক্যাম্পাসব্রিজের সাথে সংযোগ করা যাচ্ছে না। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
      unauthenticatedError: 'চালিয়ে যেতে অনুগ্রহ করে সাইন ইন করুন।',
      forbiddenError: 'এই অংশে আপনার প্রবেশাধিকার নেই।',
      notFoundError: 'তথ্যটি খুঁজে পাওয়া যায়নি। এটি সরানো বা অপ্রকাশিত হয়ে থাকতে পারে।',
      serverError: 'সার্ভার সাময়িকভাবে অনুপলব্ধ। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      requestFailed: 'অনুরোধটি সম্পন্ন করা যায়নি।',
      roles: {
        STUDENT: 'শিক্ষার্থী',
        RECRUITER: 'রিক্রুটার',
        ADMIN: 'অ্যাডমিন',
      },
      orgStatuses: {
        PENDING: 'অপেক্ষমাণ',
        APPROVED: 'অনুমোদিত',
        REJECTED: 'প্রত্যাখ্যাত',
        SUSPENDED: 'স্থগিত',
      },
      skillLevels: ['নেই', 'প্রাথমিক', 'মধ্যম', 'উন্নত'],
    },
    nav: {
      mainLabel: 'প্রধান নেভিগেশন',
      tracks: 'লার্নিং ট্র্যাক',
      workflow: 'কার্যপদ্ধতি',
      matching: 'দক্ষতা ম্যাচিং',
      docs: 'ডকস',
      dashboard: 'ড্যাশবোর্ড',
      learn: 'শিখুন',
      practice: 'অনুশীলন',
      skills: 'দক্ষতা',
      jobs: 'চাকরি',
      applications: 'আবেদনসমূহ',
      tests: 'টেস্ট',
      profile: 'প্রোফাইল',
      organization: 'প্রতিষ্ঠান',
      organizations: 'প্রতিষ্ঠানসমূহ',
      switchToDark: 'ডার্ক মোডে পরিবর্তন করুন',
      switchToLight: 'লাইট মোডে পরিবর্তন করুন',
      themeLightLabel: 'লাইট',
      themeDarkLabel: 'ডার্ক',
      switchLanguage: 'Switch to English (ইংরেজিতে দেখুন)',
      openMenu: 'নেভিগেশন মেনু খুলুন',
      closeMenu: 'নেভিগেশন মেনু বন্ধ করুন',
    },
    footer: {
      tagline:
        'বাংলাদেশের সিএসই শিক্ষার্থীদের বিশ্ববিদ্যালয়ের পড়াশোনা ও বাস্তব সফটওয়্যার ইঞ্জিনিয়ারিং ক্যারিয়ারের সেতুবন্ধন—বাস্তবমুখী অনুশীলন, যাচাইকৃত দক্ষতা ও স্বচ্ছ নিয়োগের মাধ্যমে।',
      platformHeading: 'প্ল্যাটফর্ম',
      tracksHeading: 'মূল ট্র্যাকসমূহ',
      trustHeading: 'অ্যাকাউন্ট ও নিরাপত্তা',
      homeLink: 'হোম',
      workflowLink: 'কীভাবে কাজ করে',
      matchingLink: 'ব্যাখ্যাযোগ্য ম্যাচিং',
      docsLink: 'আর্কিটেকচার ও ডকস',
      learnLink: 'লার্নিং ট্র্যাক',
      studentSignUp: 'শিক্ষার্থী নিবন্ধন',
      recruiterSignUp: 'রিক্রুটার নিবন্ধন',
      signInLink: 'অ্যাকাউন্ট লগইন',
      privacyNote: 'আবেদনের সময়ই কেবল ব্যক্তিগত PDF সিভি শেয়ার হয়',
      biasFreeNote: 'ম্যাচিংয়ে সিজিপিএ বা বিশ্ববিদ্যালয় বৈষম্য নেই',
      utcNote: 'UTC সময়নির্ভর সার্ভার-নিয়ন্ত্রিত অ্যাসেসমেন্ট',
      copyright: '© ২০২৬ CampusBridge। সিএসই শিক্ষা ও প্রযুক্তি নিয়োগের জন্য নির্মিত।',
      marketBadge: 'বাংলাদেশ সিএসই ফোকাস · EN / বাংলা',
      trackNames: [
        'প্রোগ্রামিং ফান্ডামেন্টালস',
        'ডিএসএ ও প্রবলেম সলভিং',
        'এসকিউএল ও ডেটাবেস',
        'কম্পিউটার নেটওয়ার্কিং',
        'অপারেটিং সিস্টেমস',
        'এআই / এমএল থিওরি',
        'ব্যাকএন্ড ডিজাইন ও লজিক',
      ],
    },
    landing: {
      eyebrow: 'বিশ্ববিদ্যালয় থেকে ইন্ডাস্ট্রি ক্যারিয়ার ব্রিজ · বাংলাদেশ',
      heroBrand: 'CampusBridge.',
      heroHeadline: 'যাচাইকৃত সিএসই দক্ষতা।',
      heroSubtitle:
        'একটি সমন্বিত প্ল্যাটফর্ম যেখানে সিএসই শিক্ষার্থীরা মূল ট্র্যাকগুলো অনুশীলন করে, নির্ভুল যাচাইকৃত দক্ষতার স্তর অর্জন করে, চাকরির ম্যাচ বিশ্লেষণ দেখে এবং কোম্পানির অ্যাসেসমেন্টে অংশ নেয়।',
      ctaPrimarySignedOut: 'বিনামূল্যে শুরু করুন',
      ctaSecondarySignedOut: 'সাইন ইন',
      ctaPrimarySignedIn: 'ওয়ার্কস্পেসে যান',
      ctaSecondarySignedIn: 'ট্র্যাকসমূহ দেখুন',
      healthChecking: 'ব্যাকএন্ড সংযোগ পরীক্ষা করা হচ্ছে…',
      healthConnected: 'ব্যাকএন্ড সংযুক্ত',
      healthUnavailable: 'ব্যাকএন্ড সংযোগ বিচ্ছিন্ন',
      heroFloatingPill: 'যাচাইকৃত দক্ষতা। ন্যায্য ক্যারিয়ার।',
      heroVisualLabel: 'CampusBridge যাচাইকৃত দক্ষতার ব্যাজ। ঘোরাতে টানুন, অথবা উল্টাতে Enter চাপুন।',
      heroVisualHint: 'ঘোরাতে টানুন · উল্টাতে ক্লিক করুন',
      heroTrackPill: 'ট্র্যাক',
      heroQuickSteps: [
        { num: '০১', title: '৭টি সিএসই ট্র্যাক শিখুন', subtitle: 'ধাপে ধাপে পাঠ ও অনুশীলন' },
        { num: '০২', title: 'যাচাইকৃত প্রমাণ অর্জন করুন', subtitle: 'সময়নির্ভর নির্ভুল পরীক্ষা' },
        { num: '০৩', title: 'স্বচ্ছ জব ম্যাচ পান', subtitle: 'দক্ষতা-ভিত্তিক ওয়েটেড স্কোর' },
      ],
      previewBadge: 'যাচাইকৃত দক্ষতা ধাপ',
      previewTitle: 'পাঠ অগ্রগতি থেকে ব্যাখ্যাযোগ্য জব ম্যাচ',
      previewSubtitle: 'শুধু পাঠ শেষ করা মানেই দক্ষতা নয়—প্ল্যাটফর্ম পরীক্ষায় উত্তীর্ণ হলেই যাচাইকৃত স্তর যুক্ত হয়।',
      previewSteps: ['৭টি সিএসই ট্র্যাক', 'সময়নির্ভর পরীক্ষা', 'যাচাইকৃত স্তর ০–৩', 'ওয়েটেড ম্যাচ'],
      previewSampleLabel: 'নমুনা ম্যাচ হিসাব',
      previewSampleRole: 'জুনিয়র ব্যাকএন্ড ইন্টার্ন (ঢাকা / রিমোট)',
      previewSampleScoreLabel: '৬০% ম্যাচ',
      previewSampleBreakdown: [
        { skill: 'Java / ব্যাকএন্ড', req: 'আবশ্যক L2', verified: 'যাচাইকৃত L2', weight: 'গুরুত্ব ২' },
        { skill: 'SQL ও ডেটাবেস', req: 'আবশ্যক L2', verified: 'যাচাইকৃত L1', weight: 'গুরুত্ব ২' },
        { skill: 'Git / টুলিং', req: 'অগ্রাধিকার L1', verified: 'যাচাইকৃত L0', weight: 'গুরুত্ব ১' },
      ],
      previewNote: 'সিস্টেম ডিজাইনের সূত্রের উদাহরণ: আবশ্যক গুরুত্ব ২, অগ্রাধিকার গুরুত্ব ১। সিজিপিএ বা প্রতিষ্ঠানের নাম ব্যবহৃত হয় না।',
      workflowEyebrow: 'দ্বিমুখী কার্যপ্রবাহ',
      workflowTitle: 'শিক্ষার্থী ও নিয়োগদাতা—উভয়ের জন্যই সুসংগঠিত',
      workflowSubtitle:
        'বিচ্ছিন্ন কোর্স বা অস্পষ্ট সিভি ফিল্টার নয়; প্রতিটি ধাপ যাচাইকৃত দক্ষতাকে বাস্তব নিয়োগের সাথে যুক্ত করে।',
      studentCard: {
        badge: 'সিএসই শিক্ষার্থীদের জন্য',
        title: 'মার্কশিটের বাইরেও প্রমাণিত দক্ষতা গড়ুন',
        description: 'কম্পিউটার সায়েন্সের মূল ভিত্তিগুলোতে অনুশীলন করুন এবং নির্ভুল মূল্যায়নের মাধ্যমে নিজের যোগ্যতা প্রমাণ করুন।',
        points: [
          'একাডেমিক প্রোফাইল ও নিরাপদ ব্যক্তিগত PDF সিভি সংরক্ষণ (সর্বোচ্চ ৫ মেগাবাইট)',
          'প্রোগ্রামিং থেকে ব্যাকএন্ড ডিজাইন পর্যন্ত ৭টি সুবিন্যস্ত সিএসই ট্র্যাক',
          'সময়নির্ভর প্ল্যাটফর্ম অ্যাসেসমেন্ট থেকে অর্জিত যাচাইকৃত দক্ষতার স্তর',
          'প্রতিটি চাকরির জন্য ঘাটতি থাকা দক্ষতা ও সংশ্লিষ্ট লার্নিং ট্র্যাকের নির্দেশনা',
        ],
        cta: 'শিক্ষার্থী অ্যাকাউন্ট খুলুন',
      },
      recruiterCard: {
        badge: 'টেক রিক্রুটারদের জন্য',
        title: 'যাচাইকৃত মৌলিক দক্ষতার ভিত্তিতে প্রার্থী বাছাই করুন',
        description: 'অ্যাডমিন-অনুমোদিত প্রতিষ্ঠান প্রোফাইল, সিভি স্ন্যাপশট ও কাস্টম পরীক্ষার মাধ্যমে সঠিক প্রার্থী খুঁজে নিন।',
        points: [
          'অ্যাডমিন পর্যালোচনার মাধ্যমে অনুমোদিত নিরাপদ প্রতিষ্ঠান অ্যাকাউন্ট',
          'আবশ্যক ও অগ্রাধিকার দক্ষতার স্তর উল্লেখ করে চাকরির বিজ্ঞপ্তি প্রকাশ',
          'প্রার্থীর যাচাইকৃত ম্যাচ বিশ্লেষণ ও আবেদনের সাথে সংযুক্ত সিভি দেখার সুবিধা',
          'গোপন ফলাফলসহ সময়নির্ভর কোম্পানি থিওরি ও কোডিং অ্যাসেসমেন্ট',
        ],
        cta: 'প্রতিষ্ঠান নিবন্ধন করুন',
      },
      tracksEyebrow: 'কারিকুলাম ও অনুশীলন',
      tracksTitle: 'ইন্ডাস্ট্রি প্রস্তুতির জন্য ৭টি মূল সিএসই ট্র্যাক',
      tracksSubtitle:
        'প্রতিটি ট্র্যাক ট্র্যাক → মডিউল → পাঠ → অনুশীলন কাঠামো অনুসরণ করে মৌলিক ও নির্ভুল বিষয়বস্তু নিয়ে সাজানো।',
      trackExplore: 'ট্র্যাকগুলো দেখুন',
      trackAllTitle: 'সাতটি ট্র্যাক, একটি পথ',
      trackAllBody: 'যেকোনো ট্র্যাক থেকে শুরু করুন। প্ল্যাটফর্ম টেস্টে পাস করলে আপনার প্রোফাইলে যাচাইকৃত প্রমাণ যোগ হয়।',
      tracks: [
        {
          slug: 'programming',
          title: 'প্রোগ্রামিং ফান্ডামেন্টালস',
          topics: 'ভ্যারিয়েবল, কন্ট্রোল ফ্লো, ফাংশন, অ্যারে, ডিবাগিং ও পরিচ্ছন্ন কোড',
          tag: 'ভিত্তি',
        },
        {
          slug: 'dsa',
          title: 'ডেটা স্ট্রাকচার ও অ্যালগরিদম',
          topics: 'কমপ্লেক্সিটি, সার্চিং, সর্টিং, স্ট্যাক, কিউ, ট্রি ও গ্রাফ',
          tag: 'সমস্যা সমাধান',
        },
        {
          slug: 'sql',
          title: 'এসকিউএল ও ডেটাবেস',
          topics: 'SELECT, JOIN, GROUP BY, নরমালাইজেশন, ট্রানজ্যাকশন ও ইনডেক্সিং',
          tag: 'ডেটা',
        },
        {
          slug: 'networking',
          title: 'কম্পিউটার নেটওয়ার্কিং',
          topics: 'OSI / TCP-IP, DNS, HTTP, সাবনেটিং ও রাউটিং মৌলিক বিষয়',
          tag: 'সিস্টেমস',
        },
        {
          slug: 'os',
          title: 'অপারেটিং সিস্টেমস',
          topics: 'প্রসেস, থ্রেড, সিপিইউ শিডিউলিং, ভার্চুয়াল মেমোরি ও ডেডলক',
          tag: 'সিস্টেমস',
        },
        {
          slug: 'ai-ml',
          title: 'এআই / এমএল থিওরি',
          topics: 'সার্চ, CSP, সুপারভাইজড লার্নিং, মূল্যায়ন মেট্রিক্স ও ওভারফিটিং',
          tag: 'কৃত্রিম বুদ্ধিমত্তা',
        },
        {
          slug: 'backend',
          title: 'ব্যাকএন্ড ডিজাইন ও লজিক',
          topics: 'REST কন্ট্র্যাক্ট, সেশন নিরাপত্তা, ভ্যালিডেশন, ট্রানজ্যাকশন ও ক্যাশিং',
          tag: 'আর্কিটেকচার',
        },
      ],
      matchingEyebrow: 'স্বচ্ছতা ও আস্থা',
      matchingTitle: 'নিরাপত্তা ও ব্যাখ্যাযোগ্য ম্যাচিং নীতিমালা',
      matchingSubtitle: 'প্রতিটি নিয়ম নির্ধারিত, যাচাইযোগ্য এবং নবীন সিএসই প্রার্থীদের জন্য ন্যায্য।',
      pillars: [
        {
          title: 'যাচাইকৃত বনাম স্ব-ঘোষিত দক্ষতা',
          description:
            'স্ব-ঘোষিত দক্ষতা আলাদাভাবে দেখানো হয়। কেবল প্ল্যাটফর্ম পরীক্ষায় উত্তীর্ণ হলেই আপনার যাচাইকৃত স্তর বৃদ্ধি পায়।',
        },
        {
          title: 'বৈষম্যহীন মূল্যায়ন',
          description:
            'ম্যাচ স্কোরে বয়স, লিঙ্গ, সিজিপিএ বা বিশ্ববিদ্যালয়ের নাম নয়—শুধু ওয়েটেড যাচাইকৃত দক্ষতার অনুপাত ব্যবহৃত হয়।',
        },
        {
          title: 'সুরক্ষিত ব্যক্তিগত সিভি',
          description:
            'আপনার PDF সিভি ব্যক্তিগত স্টোরেজে সুরক্ষিত থাকে এবং আপনি কোনো চাকরিতে আবেদন না করা পর্যন্ত কেউ দেখতে পায় না।',
        },
        {
          title: 'সার্ভার-নিয়ন্ত্রিত পরীক্ষা',
          description:
            'অপরিবর্তনীয় পরীক্ষার সংস্করণ, UTC সার্ভার সময়সীমা, গোপন উত্তরপত্র এবং নির্ভুল ফলাফল গণনা।',
        },
      ],
      ctaBannerTitle: 'ক্যাম্পাসের শিক্ষাকে পরবর্তী ক্যারিয়ারে রূপ দিতে প্রস্তুত?',
      ctaBannerSubtitle:
        'একটি লার্নিং ট্র্যাক শুরু করুন, নিরাপদে আপনার সিভি আপলোড করুন, অথবা আপনার ইঞ্জিনিয়ারিং টিম নিবন্ধন করুন।',
      ctaBannerStudent: 'শিক্ষার্থী হিসেবে যোগ দিন',
      ctaBannerRecruiter: 'রিক্রুটার হিসেবে যোগ দিন',
    },
    auth: {
      sideEyebrow: 'CampusBridge অ্যাকাউন্ট',
      sideTitle: 'শিক্ষা, দক্ষতা যাচাই ও নিয়োগের জন্য একটি সমন্বিত অ্যাকাউন্ট।',
      sideSubtitle:
        'CSRF সুরক্ষাসহ নিরাপদ সেশন-ভিত্তিক লগইন। আপনার একাডেমিক তথ্য এবং আপলোড করা সিভি সম্পূর্ণ ব্যক্তিগত থাকে।',
      sidePoints: [
        '৭টি সিএসই ফান্ডামেন্টালস ট্র্যাকে আপনার পাঠের অগ্রগতি সংরক্ষণ করুন',
        'চাকরির আবেদনের জন্য ব্যক্তিগত PDF সিভি প্রস্তুত রাখুন',
        'রিক্রুটাররা অনুমোদিত প্রতিষ্ঠান ও প্রার্থী অ্যাসেসমেন্ট পরিচালনা করতে পারবেন',
      ],
      loginTitle: 'সাইন ইন',
      loginSubtitle: 'স্বাগতম। চালিয়ে যেতে আপনার ইমেইল ও পাসওয়ার্ড লিখুন।',
      emailLabel: 'ইমেইল',
      emailPlaceholder: 'you@university.edu.bd',
      passwordLabel: 'পাসওয়ার্ড',
      passwordPlaceholder: 'আপনার পাসওয়ার্ড লিখুন',
      toggleVisibility: 'দৃশ্যমানতা পরিবর্তন করুন',
      noAccountPrompt: 'এখানে নতুন?',
      createAccountLink: 'নতুন অ্যাকাউন্ট খুলুন',
      registerTitle: 'নতুন অ্যাকাউন্ট খুলুন',
      registerSubtitle: 'ক্যাম্পাসব্রিজে শুরু করতে আপনার অ্যাকাউন্টের ধরন নির্বাচন করুন।',
      accountTypeLabel: 'অ্যাকাউন্টের ধরন',
      studentType: 'শিক্ষার্থী',
      studentTypeDesc: 'ট্র্যাক শিখুন, দক্ষতা যাচাই করুন ও আবেদন করুন',
      recruiterType: 'রিক্রুটার',
      recruiterTypeDesc: 'প্রতিভা খুঁজুন ও অ্যাসেসমেন্ট নিন',
      fullNameLabel: 'পূর্ণ নাম',
      fullNamePlaceholder: 'যেমন: তানভীর আহমেদ',
      passwordHint: '১০ থেকে ৭২ অক্ষরের মধ্যে হতে হবে।',
      passwordStrengthLabel: 'দৈর্ঘ্য যাচাই:',
      passwordStrengthShort: 'কমপক্ষে ১০টি অক্ষর প্রয়োজন',
      passwordStrengthReady: 'ন্যূনতম দৈর্ঘ্য পূর্ণ হয়েছে',
      orgNameLabel: 'প্রতিষ্ঠানের নাম',
      orgNamePlaceholder: 'যেমন: ঢাকা ক্লাউড ল্যাবস লি.',
      orgWebsiteLabel: 'প্রতিষ্ঠানের ওয়েবসাইট',
      orgDescriptionLabel: 'প্রতিষ্ঠান সম্পর্কে',
      orgDescriptionPlaceholder: 'আপনার ইঞ্জিনিয়ারিং টিম ও কাজের ক্ষেত্র সম্পর্কে সংক্ষেপে লিখুন…',
      orgApprovalNotice: 'নতুন প্রতিষ্ঠান চাকরি বা পরীক্ষা প্রকাশ করার আগে অ্যাডমিন দ্বারা পর্যালোচিত হয়।',
      createAccountBtn: 'অ্যাকাউন্ট তৈরি করুন',
      creatingAccountBtn: 'অ্যাকাউন্ট তৈরি হচ্ছে…',
      alreadyRegisteredPrompt: 'ইতিমধ্যে নিবন্ধিত?',
      signInLink: 'সাইন ইন করুন',
    },
    profile: {
      title: 'আপনার প্রোফাইল',
      loadingProfile: 'আপনার প্রোফাইল লোড হচ্ছে…',
      academicHeading: 'প্রোফাইলের তথ্য',
      educationHeading: 'শিক্ষাগত তথ্য',
      linksHeading: 'অনলাইন লিংক',
      fullName: 'পূর্ণ নাম',
      university: 'বিশ্ববিদ্যালয়',
      degree: 'ডিগ্রি',
      department: 'বিভাগ',
      semester: 'সেমিস্টার',
      graduationYear: 'স্নাতক বছর',
      cgpa: 'সিজিপিএ (CGPA)',
      cgpaHint: 'ব্যক্তিগত। জব ম্যাচিংয়ে কখনোই ব্যবহৃত হয় না।',
      githubUrl: 'GitHub লিংক',
      portfolioUrl: 'পোর্টফোলিও লিংক',
      bio: 'আপনার সম্পর্কে',
      saveProfile: 'প্রোফাইল সংরক্ষণ করুন',
      cvsHeading: 'সিভি (CV)',
      cvsHint: 'সর্বোচ্চ ৫টি PDF, প্রতিটি সর্বোচ্চ ৫ মেগাবাইট।',
      cvPrivacy: 'কোনো চাকরির আবেদনে যে সিভি যুক্ত করবেন, শুধু সেই সিভি সংশ্লিষ্ট রিক্রুটার দেখতে পারবেন।',
      uploadCv: 'সিভি আপলোড করুন',
      uploadingCv: 'আপলোড হচ্ছে…',
      loadingCvs: 'সিভি লোড হচ্ছে…',
      noCvTitle: 'এখনো কোনো সিভি আপলোড করা হয়নি',
      noCvBody: 'চাকরিতে আবেদনের সময় সংযুক্ত করতে একটি PDF সিভি আপলোড করুন।',
      uploadedPrefix: 'আপলোড হয়েছে',
      confirmDeleteCv: 'মুছে ফেলবেন',
      skillsHeading: 'দক্ষতা',
      skillLevelsLink: 'দক্ষতার স্তর',
      skillsSubtitle: 'প্ল্যাটফর্ম অ্যাসেসমেন্টে উত্তীর্ণ হলে যাচাইকৃত দক্ষতা অর্জিত হয়। জব ম্যাচিংয়ে এই যাচাইকৃত স্তর ব্যবহার করা হয়।',
      loadingSkills: 'দক্ষতা লোড হচ্ছে…',
      noSkillsTitle: 'এখনো কোনো দক্ষতা যুক্ত হয়নি',
      noSkillsBody: 'যাচাইকৃত দক্ষতার স্তর অর্জন করতে একটি প্ল্যাটফর্ম অ্যাসেসমেন্টে উত্তীর্ণ হন।',
      colVerified: 'যাচাইকৃত',
      colDeclared: 'স্ব-ঘোষিত',
      editDeclaredBtn: 'স্ব-ঘোষিত দক্ষতা সম্পাদনা করুন',
      declaredHeading: 'স্ব-ঘোষিত দক্ষতা',
      declaredSubtitle: 'রিক্রুটারদের জানান আপনি কী কী জানেন। এটি আপনার যাচাইকৃত স্তর পরিবর্তন করে না।',
      loadingCatalog: 'দক্ষতার তালিকা লোড হচ্ছে…',
      emptyCatalogTitle: 'দক্ষতার তালিকা খালি',
      emptyCatalogBody: 'প্ল্যাটফর্মে এখনো কোনো দক্ষতা যুক্ত করা হয়নি।',
      levelAriaSuffix: 'স্তর',
      notDeclaredOption: 'ঘোষিত নয়',
      maxDeclaredError: 'সর্বোচ্চ {max}টি দক্ষতা নির্বাচন করা যাবে।',
      saveSkills: 'দক্ষতা সংরক্ষণ করুন',
      closeBtn: 'বন্ধ করুন',
    },
    recruiter: {
      noOrgTitle: 'আপনি এখনো কোনো প্রতিষ্ঠানের সদস্য নন',
      loadingOrg: 'আপনার প্রতিষ্ঠানের তথ্য লোড হচ্ছে…',
      statusText: {
        PENDING: 'একজন অ্যাডমিন আপনার প্রতিষ্ঠান পর্যালোচনা করছেন। ইতিমধ্যে আপনি প্রতিষ্ঠানের তথ্য হালনাগাদ করতে পারবেন।',
        APPROVED: 'আপনার প্রতিষ্ঠান অনুমোদিত হয়েছে।',
        REJECTED: 'আপনার প্রতিষ্ঠান অনুমোদিত হয়নি। অনুগ্রহ করে CampusBridge অ্যাডমিনিস্ট্রেটরদের সাথে যোগাযোগ করুন।',
        SUSPENDED: 'আপনার প্রতিষ্ঠান বর্তমানে স্থগিত রয়েছে। পুনরায় চালু না হওয়া পর্যন্ত চাকরি ও পরীক্ষা বন্ধ থাকবে।',
      },
      detailsHeading: 'প্রতিষ্ঠানের বিস্তারিত',
      nameLabel: 'নাম',
      websiteLabel: 'ওয়েবসাইট',
      descriptionLabel: 'বিবরণ',
    },
    admin: {
      title: 'প্রতিষ্ঠানসমূহ',
      subtitle: 'রিক্রুটাররা চাকরি বা পরীক্ষা প্রকাশ করার আগে প্রতিষ্ঠান অনুমোদন করুন। প্রতিটি পরিবর্তন অডিট করা হয়।',
      statusTabLabel: 'অবস্থা',
      loadingOrgs: 'প্রতিষ্ঠান তালিকা লোড হচ্ছে…',
      emptyPrefix: 'কোনো',
      emptySuffix: 'প্রতিষ্ঠান নেই',
      registeredPrefix: 'নিবন্ধিত',
      paginationLabel: 'পৃষ্ঠা নেভিগেশন',
      pageBadge: 'পৃষ্ঠা {page} / {total}',
      actions: {
        Approve: 'অনুমোদন',
        Reject: 'প্রত্যাখ্যান',
        Suspend: 'স্থগিত',
        Reinstate: 'পুনর্বহাল',
      },
    },
    learning: {
      eyebrow: 'শিক্ষা',
      title: 'লার্নিং ট্র্যাকসমূহ',
      subtitle:
        'নিজের গতিতে সংক্ষিপ্ত পাঠগুলো সম্পন্ন করুন। পাঠের অগ্রগতি আপনার অ্যাকাউন্টে সংরক্ষিত থাকে। যাচাইকৃত দক্ষতা কেবল ট্র্যাক অ্যাসেসমেন্টে উত্তীর্ণ হলেই অর্জিত হয়।',
      tracksLabel: 'ট্র্যাকসমূহ',
      loadingTracks: 'ট্র্যাক লোড হচ্ছে…',
      noTracksTitle: 'এখনো কোনো ট্র্যাক প্রকাশিত হয়নি।',
      noTracksBody: 'শীঘ্রই আবার দেখুন।',
      lessonsCount: '{total}টির মধ্যে {done}টি পাঠ',
      completedLabel: 'সম্পন্ন',
      startTrack: 'ট্র্যাক শুরু করুন',
      continueTrack: 'চালিয়ে যান',
      reviewTrack: 'পুনরায় দেখুন',
      allTracks: 'সকল ট্র্যাক',
      loadingTrack: 'ট্র্যাক লোড হচ্ছে…',
      yourProgress: 'আপনার অগ্রগতি',
      lessonsComplete: '{total}টির মধ্যে {done}টি পাঠ সম্পন্ন',
      noLessonsTitle: 'এই ট্র্যাকে এখনো কোনো পাঠ নেই।',
      modulePrefix: 'মডিউল',
      completedSr: '(সম্পন্ন)',
      minShort: 'মিনিট',
      loadingLesson: 'পাঠ লোড হচ্ছে…',
      breadcrumbLabel: 'ব্রেডক্রাম্ব',
      minRead: 'মিনিটের পাঠ',
      previousLesson: 'পূর্ববর্তী পাঠ',
      nextLesson: 'পরবর্তী পাঠ',
      backToTrack: 'ট্র্যাকে ফিরে যান',
      lessonCompletionLabel: 'পাঠ সমাপ্তি',
      completedPrompt: 'আপনি এই পাঠটি সম্পন্ন করেছেন।',
      finishedPrompt: 'পড়া শেষ হয়েছে?',
      completionNote:
        'পাঠ সম্পন্ন করলে অগ্রগতি সংরক্ষিত হয়। এতে দক্ষতা যাচাই হয় না; এর জন্য ট্র্যাক অ্যাসেসমেন্টে উত্তীর্ণ হতে হবে।',
      markIncomplete: 'অসম্পন্ন হিসেবে চিহ্নিত করুন',
      markComplete: 'সম্পন্ন হিসেবে চিহ্নিত করুন',
      notSavedPrefix: 'আপনার অগ্রগতি সংরক্ষিত হয়নি।',
      practiceSkillLink: '{skill} প্রশ্ন অনুশীলন করুন →',
      studentOnlyProgress: 'পাঠের অগ্রগতি কেবল শিক্ষার্থী অ্যাকাউন্টের জন্য সংরক্ষিত হয়।',
    },
    guards: {
      checkingSession: 'আপনার সেশন যাচাই করা হচ্ছে…',
      noAccessTitle: 'প্রবেশাধিকার নেই',
      noAccessBody: 'আপনার অ্যাকাউন্টের জন্য এই পেজটি অনুমোদিত নয়।',
      notFoundTitle: 'পেজটি পাওয়া যায়নি',
      notFoundBody: 'আপনি যে পেজটি খোলার চেষ্টা করছেন তা বিদ্যমান নেই।',
    },
  },
};
