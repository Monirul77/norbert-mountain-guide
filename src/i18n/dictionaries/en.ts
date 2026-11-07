/*
 * English UI strings.
 *
 * This file is the shape of a dictionary: `de.ts` is typed against it, so a
 * key added here must be translated there before the project type-checks.
 *
 * Editorial content (expeditions, journal entries, FAQ answers, partners,
 * resources, credentials…) is NOT here — it lives per-locale in `src/data`,
 * next to the structure it belongs to. What is here is the chrome around it:
 * headings, labels, buttons, hints and status text.
 *
 * `<select>` options are `{ value, label }` pairs on purpose. The label is
 * translated; the value is the string the backend already receives today and
 * is identical in every locale, so switching language never changes a payload.
 */

export const en = {
  /* ── Page metadata ─────────────────────────────────────────────── */
  meta: {
    home: {
      title: "Norbert Mountain Guide",
      description:
        "Guided by experience. Inspired by nature. IFMGA certified mountain guide leading expeditions across the Alps, Norway and Patagonia.",
    },
    expeditions: {
      title: "Expeditions — Norbert Mountain Guide",
      description:
        "Guided ski touring and mountaineering expeditions across the Alps, Norway and beyond.",
    },
    journal: {
      title: "Journal — Norbert Mountain Guide",
      description: "Trip memos, lessons and reflections from the mountains.",
    },
    imprint: { title: "Imprint — Norbert Mountain Guide" },
    privacy: { title: "Privacy Policy — Norbert Mountain Guide" },
    equipment: { title: "Equipment List — Norbert Mountain Guide" },
    contact: {
      title: "Get in touch — Norbert Mountain Guide",
      description:
        "Ask about a trip or share feedback from one we already took. I usually reply within 48 hours.",
    },
  },

  /* ── Shared chrome ─────────────────────────────────────────────── */
  common: {
    logoAlt: "Norb.Rocks — Ski & Mountaineering Guide",
    homeAriaLabel: "Norb.Rocks — home",
    backToHome: "Back to home",
    planYourAdventure: "Plan Your Adventure",
    languageSwitcherLabel: "Switch language",
  },

  /* ── Navbar ────────────────────────────────────────────────────── */
  nav: {
    items: [
      { href: "/#approach", label: "My Approach" },
      { href: "/#expeditions", label: "Expeditions" },
      { href: "/#stories", label: "Stories" },
      { href: "/#journal", label: "Journal" },
      { href: "/#preparation", label: "Preparation" },
      { href: "/#connect", label: "Let's Connect" },
    ],
    toggleMenu: "Toggle menu",
    switchToDay: "Switch to day mode",
    switchToNight: "Switch to night mode",
    dayMode: "Day Mode",
    nightMode: "Night Mode",
    // The guide's own way in. Not a visitor-facing feature, which is why it
    // sits at the bottom of the menu panel rather than in the main nav.
    adminLogin: "Login as Admin",
  },

  /* ── Hero ──────────────────────────────────────────────────────── */
  hero: {
    eyebrow: "Guided by Experience. Inspired by Nature.",
    headingLine1: "Mountains",
    headingLine2: "shape us.",
    accentLine1: "I’m here to guide",
    accentLine2: "your journey.",
    body:
      "I believe in small groups, real connections and experiences that stay with you long after the mountain is behind us.",
    myStory: "My Story",
    portraitAlt: "Norbert, IFMGA Mountain Guide",
    trust: [
      {
        icon: "mountain",
        title: "Deep Knowledge",
        description: "Years in the mountains, in all conditions.",
      },
      {
        icon: "heart",
        title: "People First",
        description: "Your safety, growth and experience come first.",
      },
      {
        icon: "leaf",
        title: "Respect Nature",
        description: "We leave no trace and move with humility.",
      },
    ],
  },

  /* ── Quote banner ──────────────────────────────────────────────── */
  quote: {
    line1: "The mountains do not reward speed,",
    line2: "they reveal themselves to those who are present.",
    attribution: "— NORBERT",
    role: "IFMGA Mountain Guide",
  },

  /* ── Expeditions section ───────────────────────────────────────── */
  expeditions: {
    eyebrow: "Expeditions",
    headingLine1: "Journeys with",
    headingLine2: "purpose.",
    body:
      "Every expedition is crafted with intention. From iconic peaks to hidden gems, each adventure is about more than reaching the summit.",
    exploreAll: "Explore All Expeditions",
    scrollerLabel: "Next expeditions",
    scrollerLabelBack: "Previous expeditions",
  },

  /** Rendered on an expedition card. */
  expeditionCard: {
    /** `{days}` is replaced with the trip length. */
    days: "{days} Days",
  },

  /** Keyed by `Expedition.region`, which stays an English key in the data. */
  regions: {
    ALPS: "ALPS",
    AUSTRIA: "AUSTRIA",
    NORWAY: "NORWAY",
    PATAGONIA: "PATAGONIA",
    ALASKA: "ALASKA",
  },

  /** Keyed by `DifficultyLevel["label"]`, which also drives the dot colour. */
  difficulty: {
    Easy: "Easy",
    Moderate: "Moderate",
    Advanced: "Advanced",
  },

  /* ── Philosophy ────────────────────────────────────────────────── */
  philosophy: {
    eyebrow: "Beyond the Summit",
    headingLine1: "It’s not just",
    headingLine2: "about the",
    headingLine3: "peak.",
  },

  /* ── Credentials ───────────────────────────────────────────────── */
  credentials: {
    eyebrow: "Credentials",
    headingLine1: "Professional",
    headingLine2: "Qualifications.",
    body:
      "Every certification was earned through years of practice in the mountains — across Europe, Canada, and beyond.",
    activeCertifications: "Active Certifications",
  },

  /* ── Preparation / guide information ───────────────────────────── */
  guideInfo: {
    eyebrow: "Preparation",
    headingLine1: "Prepared for",
    headingLine2: "the mountains.",
    body:
      "Safety and preparation sit quietly behind every trip. Here is how I stay ready — and how we get you ready — long before we reach the trailhead.",
    difficultyScale: "Trip Difficulty Scale",
    beforeYourTrip: "Before Your Trip",
    preTripForms: [
      {
        href: "/waiver",
        label: "Sign the Waiver",
        description:
          "Once you have signed up for a trip, this is the next step. Every guest signs an acknowledgement of risk — including the principle of individual responsibility — before we set out.",
      },
      {
        href: "/skill-assessment",
        label: "Skill Assessment",
        description:
          "A short self-assessment of your experience and fitness, so I can match you to the right expedition and prepare properly for it.",
      },
      {
        href: "/equipment",
        label: "View Equipment List",
        description:
          "The full gear checklist for ski touring and ski mountaineering, including what's mandatory, what's recommended, and what can be rented.",
      },
    ],
  },

  /* ── Journal section ───────────────────────────────────────────── */
  journal: {
    eyebrow: "Journal",
    headingLine1: "Stories from",
    headingLine2: "the mountains.",
    body:
      "Reflections, lessons and moments that stay with me — and may inspire your own path.",
    readJournal: "Read Journal",
    scrollerLabel: "Next posts",
    scrollerLabelBack: "Previous posts",
    /** `{minutes}` is replaced with the estimated reading time. */
    readTime: "{minutes} min read",
    backToJournal: "Back to Journal",
    /** `{name}` is the author's byline. */
    writtenBy: "Written by {name}",
    sampleNote: "Sample entry — real stories will take their place.",
    readStory: "Read the story",
    relatedJourney: "See the journey",
  },

  /* ── Mountain conditions ───────────────────────────────────────── */
  conditions: {
    eyebrow: "Mountain Conditions",
    scrollerLabel: "Next locations",
    scrollerLabelBack: "Previous locations",
    heading: "Current Conditions",
    liveDataPrefix: "Live weather model data",
    attribution: "Weather data by Open-Meteo.com",
    licence: "CC BY 4.0",
    disclaimer:
      "A forecast model, not a snowpack observation. Always check the avalanche bulletin before you go.",
    snow: "Snow",
    wind: "Wind",
    avalanche: "Avalanche",
    /** `{region}` is the warning service's own wording for the forecast area. */
    officialBulletin: "Official bulletin — {region}",
    noBulletin: "No public avalanche bulletin",
    noBulletinHint: "Rely on resort patrol and local guiding advice.",
    loading: "Loading live conditions…",
    noReading: "No reading available",
    unavailable: "Live conditions unavailable",
    retry: "Retry",
    pastUnavailable: "Last 24 h unavailable",
    /** `{amount}` is a formatted depth, e.g. "12 cm". */
    pastSnow: "{amount} modelled, last 24 h",
    pastNone: "No snow modelled, last 24 h",
    nextUnavailable: "Next 24 h unavailable",
    nextSnow: "{amount} forecast, next 24 h",
    nextNone: "None forecast, next 24 h",
    /** `{time}` is the clock time at the site. */
    localTime: "{time} local",
    delayed: "Delayed",
    relative: {
      justNow: "just now",
      oneMinute: "1 minute ago",
      minutes: "{count} minutes ago",
      oneHour: "1 hour ago",
      hours: "{count} hours ago",
      oneDay: "1 day ago",
      days: "{count} days ago",
    },
  },

  /* ── Destination globe ─────────────────────────────────────────── */
  map: {
    heading: "Where I Guide",
    hint: "Drag to spin — illustrative map, not for navigation",
    /** `{count}` is the number of marked regions. */
    globeLabel:
      "Globe marking {count} guiding regions. It can be dragged to spin; the list beside it gives the same information as text.",
    approximateCentre: "approximate centre",
    noExpeditions: "No expedition listed here yet.",
    /** `{location}` is the condition card's location name. */
    liveReport: "Live report above covers {location}.",
    /** Single-letter compass directions used in the coordinate readouts. */
    cardinal: { north: "N", south: "S", east: "E", west: "W" },
    /** Keyed by `MapRegion.id` in src/data/destinations.ts. */
    regions: {
      alaska: "Alaska",
      alps: "Alps",
      austria: "Austria",
      norway: "Norway",
      patagonia: "Patagonia",
    },
  },

  /* ── Useful resources ──────────────────────────────────────────── */
  resources: {
    eyebrow: "Useful Resources",
    headingLine1: "Essential tools",
    headingLine2: "for preparation.",
    body:
      "A curated set of services I rely on for planning and monitoring every expedition.",
    visit: "Visit Resource",
    /** `{name}` is the service's name. */
    logoAlt: "{name} logo",
  },

  /* ── Trusted partners ──────────────────────────────────────────── */
  partners: {
    eyebrow: "Trusted Partners",
    headingLine1: "Partners who",
    headingLine2: "share our standards.",
    body:
      "Every partner was chosen for the same reason I choose my routes — uncompromising quality and shared values.",
    visit: "Visit",
    /** `{name}` is the partner's name. */
    logoAlt: "{name} logo",
  },

  /* ── FAQ ───────────────────────────────────────────────────────── */
  faq: {
    eyebrow: "FAQ",
    headingLine1: "Common",
    headingLine2: "Questions.",
  },

  /* ── Closing call to action ────────────────────────────────────── */
  cta: {
    eyebrow: "Ready When You Are",
    heading: "Let’s create something unforgettable.",
    getInTouch: "Get in touch",
  },

  /* ── Footer ────────────────────────────────────────────────────── */
  footer: {
    tagline: "Based in the Alps. Guiding worldwide.",
    instagram: "Instagram",
    email: "Email",
    whatsapp: "WhatsApp",
    privacy: "Privacy Policy",
    imprint: "Imprint",
    certified: "IFMGA Certified",
  },

  /* ── Standalone pages ──────────────────────────────────────────── */
  pages: {
    expeditions: {
      eyebrow: "Expeditions",
      title: "Journeys with purpose.",
      subtitle:
        "A growing collection of guided journeys. Open a card for the report — facts first, then the days.",
      backToExpeditions: "Back to Expeditions",
      factsHeading: "At a glance",
      sampleNote:
        "Sample journey report — the layout is real; the days will be written when the guide supplies them.",
      enquire: "Enquire about this journey",
      relatedStory: "Read the trip notes",
    },
    journal: {
      eyebrow: "Journal",
      title: "Stories from the mountains.",
      subtitle:
        "Trip memos, lessons and quiet reflections from the weeks we spend together.",
      loadingStory: "Loading story…",
      storyNotFound: "Story not found",
      storyLoadError: "The story could not be loaded.",
    },
    imprint: {
      eyebrow: "Legal",
      title: "Imprint",
      subtitle: "Legal information and contact details.",
      placeholder:
        "Placeholder content — the final imprint details will be provided by the client and published here.",
      nameLine: "Norbert — IFMGA Mountain Guide",
      locationLine: "Based in the Alps. Guiding worldwide.",
      pending:
        "Full business name, registered address, VAT identification and professional supervisory authority will be listed here before launch.",
      termsHeading: "General Terms and Conditions",
    },
    equipment: {
      eyebrow: "Preparation",
      title: "Equipment List",
      subtitle: "What to bring, and what's provided.",
    },
    privacy: {
      eyebrow: "Legal",
      title: "Privacy Policy",
      subtitle: "How your information is handled.",
      placeholder:
        "Placeholder content — the final privacy policy will be provided by the client and published here.",
      usage:
        "Any details you share through the forms on this site are used solely to respond to your enquiry and to plan your trip. They are never sold or shared with third parties.",
      pending:
        "The full policy — covering data storage, retention, cookies and your rights — will be added to this page before launch.",
    },
  },

  /* ── Forms ─────────────────────────────────────────────────────── */
  forms: {
    shared: {
      honeypotLabel: "Leave this field blank",
      sending: "Sending…",
      networkError:
        "Could not reach the server. Please check your connection and try again.",
      invalidResponse:
        "The server returned an unexpected response. Please try again.",
      unknownError: "Something went wrong. Please try again.",
    },

    contact: {
      eyebrow: "Contact",
      title: "Get in touch.",
      subtitle:
        "A trip you have in mind, or a word after one we shared. I usually reply within 48 hours.",
      intentLabel: "What's this about?",
      intentEnquiry: "A trip I'm considering",
      intentFeedback: "Feedback from a past trip",
      writeDirectly: "Write directly",
      replyPromise: "I usually reply within 48 hours.",
      quotesHeading: "From past guests",
    },

    register: {
      eyebrow: "Registration",
      title: "Reserve your place.",
      subtitle:
        "Tell me a little about you and the journey you have in mind. I usually reply within 48 hours.",
      name: "Full name",
      namePlaceholder: "Your name",
      email: "Email",
      emailPlaceholder: "you@example.com",
      phone: "Phone",
      phonePlaceholder: "Optional",
      expedition: "Preferred expedition",
      expeditionPlaceholder: "Choose an expedition",
      expeditionUndecided: "Undecided / need advice",
      dates: "Preferred dates",
      datesHint: "Approximate is fine.",
      datesPlaceholder: "e.g. Late February 2026",
      group: "Group size",
      groupPlaceholder: "Select group size",
      groupOptions: [
        { value: "Just me", label: "Just me" },
        { value: "2 people", label: "2 people" },
        { value: "3–4 people", label: "3–4 people" },
        { value: "5 or more", label: "5 or more" },
      ],
      experience: "Experience level",
      experiencePlaceholder: "Select your level",
      experienceOptions: [
        { value: "New to the mountains", label: "New to the mountains" },
        { value: "Some experience", label: "Some experience" },
        { value: "Experienced", label: "Experienced" },
        { value: "Very experienced", label: "Very experienced" },
      ],
      message: "Anything else?",
      messageHint: "Goals, questions, or anything I should know.",
      messagePlaceholder: "Tell me about what you're hoping for…",
      consent: "I'd like Norbert to contact me about this enquiry.",
      submit: "Submit Registration",
    },

    feedback: {
      eyebrow: "Feedback",
      title: "Share your experience.",
      subtitle:
        "Your reflections help me keep improving every journey. Thank you for taking a moment to share them.",
      name: "Name",
      namePlaceholder: "Your name (optional)",
      email: "Email",
      emailPlaceholder: "Optional",
      expedition: "Which expedition?",
      expeditionPlaceholder: "Select an expedition",
      expeditionGeneral: "General feedback",
      rating: "Overall experience",
      ratingPlaceholder: "Select a rating",
      ratingOptions: [
        { value: "Excellent", label: "Excellent" },
        { value: "Very good", label: "Very good" },
        { value: "Good", label: "Good" },
        { value: "Fair", label: "Fair" },
        { value: "Poor", label: "Poor" },
      ],
      positives: "What went well?",
      positivesPlaceholder: "The moments that stayed with you…",
      improvements: "What could be better?",
      improvementsPlaceholder: "Anything I could improve…",
      recommend: "Would you recommend a trip with Norbert?",
      recommendPlaceholder: "Select an answer",
      recommendOptions: [
        { value: "Yes, definitely", label: "Yes, definitely" },
        { value: "Probably", label: "Probably" },
        { value: "Not sure", label: "Not sure" },
        { value: "No", label: "No" },
      ],
      testimonial: "You may share my feedback as an anonymous testimonial.",
      submit: "Send Feedback",
    },

    waiver: {
      eyebrow: "Waiver",
      title: "Acknowledgement of risk.",
      subtitle:
        "This is only needed once you have signed up for a trip. A clear understanding of risk keeps everyone safe in the mountains — please read and complete the acknowledgement below before we set out.",
      name: "Participant full name",
      namePlaceholder: "Full legal name",
      dob: "Date of birth",
      emergencyName: "Emergency contact name",
      emergencyNamePlaceholder: "Contact name",
      emergencyPhone: "Emergency contact phone",
      emergencyPhonePlaceholder: "Contact phone",
      medical: "Medical conditions",
      medicalHint:
        "Allergies, medication, injuries — anything relevant to your safety.",
      medicalPlaceholder: "Leave blank if none apply.",
      acknowledgements: "Acknowledgements",
      acknowledgementsHint:
        "Each statement must be accepted before the waiver can be signed.",
      acknowledgementItems: [
        "I understand that mountaineering and ski touring carry inherent risks, including injury.",
        "I agree to follow the guide's instructions and decisions at all times.",
        "I confirm I hold valid travel and mountain-rescue insurance for the trip.",
        "I have declared any relevant medical conditions above.",
        "I acknowledge the principle of INDIVIDUAL RESPONSIBILITY when being in the mountains and I will comply accordingly.",
      ],
      signature: "Signature (type full name)",
      signatureHint: "Type your full name exactly as entered above.",
      signaturePlaceholder: "Type your full name",
      date: "Date",
      signing: "Signing…",
      submit: "Sign Waiver",
    },

    skill: {
      eyebrow: "Skill Assessment",
      title: "Find the right trip.",
      subtitle:
        "A short self-assessment helps me match you to the right expedition and prepare properly. There are no wrong answers — honesty keeps everyone safe.",
      name: "Full name",
      namePlaceholder: "Your name",
      email: "Email",
      emailPlaceholder: "you@example.com",
      ability: "Skiing / mountaineering ability",
      abilityPlaceholder: "Select your ability",
      abilityOptions: [
        { value: "Beginner", label: "Beginner" },
        { value: "Intermediate", label: "Intermediate" },
        { value: "Advanced", label: "Advanced" },
        { value: "Expert", label: "Expert" },
      ],
      years: "Years of experience",
      yearsPlaceholder: "Select experience",
      yearsOptions: [
        { value: "Less than 1 year", label: "Less than 1 year" },
        { value: "1–3 years", label: "1–3 years" },
        { value: "3–5 years", label: "3–5 years" },
        { value: "5–10 years", label: "5–10 years" },
        { value: "10+ years", label: "10+ years" },
      ],
      avalanche: "Avalanche training",
      avalanchePlaceholder: "Select level",
      avalancheOptions: [
        { value: "None", label: "None" },
        { value: "AST 1 / equivalent", label: "AST 1 / equivalent" },
        { value: "AST 2 / equivalent", label: "AST 2 / equivalent" },
        { value: "Professional", label: "Professional" },
      ],
      elevation: "Comfortable daily elevation gain",
      elevationPlaceholder: "Select range",
      elevationOptions: [
        { value: "Up to 500 m", label: "Up to 500 m" },
        { value: "500–1000 m", label: "500–1000 m" },
        { value: "1000–1500 m", label: "1000–1500 m" },
        { value: "1500 m or more", label: "1500 m or more" },
      ],
      fitness: "Current fitness",
      fitnessPlaceholder: "Select your fitness",
      fitnessOptions: [
        { value: "Building up", label: "Building up" },
        { value: "Moderate", label: "Moderate" },
        { value: "Good", label: "Good" },
        { value: "Very good", label: "Very good" },
      ],
      technicalSkills: "Technical skills",
      technicalSkillsHint: "Tick everything you're comfortable with.",
      technicalSkillItems: [
        "Comfortable using crampons",
        "Ice axe self-arrest",
        "Roped glacier travel",
        "Ski touring / skinning uphill",
        "Reading avalanche terrain",
      ],
      notes: "Anything else about your experience?",
      notesPlaceholder: "Recent trips, injuries, goals…",
      submit: "Submit Assessment",
    },
  },

  /* ── Chat assistant ────────────────────────────────────────────── */
  chat: {
    /** Launcher button — it toggles between these two labels. */
    openLabel: "Ask about the expeditions",
    closeLabel: "Close the assistant",
    panelLabel: "Site assistant",
    title: "Ask the guide",
    subtitle: "Answers from this site's own content",
    resetLabel: "Start a new conversation",
    intro:
      "Ask about the expeditions, the gear, or how to prepare. For dates, pricing and anything personal, Norbert answers directly through the enquiry form.",
    /* Shown as one-tap buttons on an empty conversation. These are also what
     * sets the assistant's reply language: it answers in the language it is
     * asked in, so a German opener comes back in German. */
    openers: [
      "Which expedition suits me?",
      "What gear do I need?",
      "How should I prepare?",
    ],
    inputLabel: "Your question",
    placeholder: "Ask a question…",
    sendLabel: "Send",
    /* Client-side failures only. A message the backend sends in its error
     * envelope is shown as it arrives. */
    errors: {
      generic: "Something went wrong. Please try again.",
      unreachable: "Could not reach the assistant. Please check your connection.",
      unanswered: "The assistant could not answer just now. Please try again.",
    },
  },
};
