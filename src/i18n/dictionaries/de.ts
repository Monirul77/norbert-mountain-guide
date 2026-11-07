/*
 * German UI strings.
 *
 * Typed against `en.ts`, so this file cannot fall behind: a key added to the
 * English dictionary fails the build here until it is translated.
 *
 * Form of address: the formal "Sie" is used throughout, which is what a
 * German-speaking visitor expects from a professional guiding service and
 * from the waiver and privacy pages in particular. Buttons and calls to
 * action are phrased with the infinitive ("Abenteuer planen"), which reads
 * naturally and stays neutral.
 *
 * `<select>` option VALUES are deliberately left in English — they are the
 * strings the backend already receives. Only the visible `label` is German.
 */

import type { Dictionary } from "@/i18n";

export const de: Dictionary = {
  /* ── Page metadata ─────────────────────────────────────────────── */
  meta: {
    home: {
      title: "Norbert Bergführer",
      description:
        "Geführt von Erfahrung. Inspiriert von der Natur. IFMGA-zertifizierter Bergführer für Expeditionen in den Alpen, in Norwegen und Patagonien.",
    },
    expeditions: {
      title: "Expeditionen — Norbert Bergführer",
      description:
        "Geführte Skitouren- und Bergsteigerexpeditionen in den Alpen, in Norwegen und darüber hinaus.",
    },
    journal: {
      title: "Journal — Norbert Bergführer",
      description: "Tourennotizen, Lektionen und Gedanken aus den Bergen.",
    },
    imprint: { title: "Impressum — Norbert Bergführer" },
    privacy: { title: "Datenschutzerklärung — Norbert Bergführer" },
    equipment: { title: "Ausrüstungsliste — Norbert Bergführer" },
    contact: {
      title: "Kontakt — Norbert Bergführer",
      description:
        "Fragen Sie nach einer Reise oder hinterlassen Sie Feedback zu einer gemeinsamen Tour. Ich antworte in der Regel innerhalb von 48 Stunden.",
    },
  },

  /* ── Shared chrome ─────────────────────────────────────────────── */
  common: {
    logoAlt: "Norb.Rocks — Ski- und Bergführer",
    homeAriaLabel: "Norb.Rocks — Startseite",
    backToHome: "Zurück zur Startseite",
    planYourAdventure: "Abenteuer planen",
    languageSwitcherLabel: "Sprache wechseln",
  },

  /* ── Navbar ────────────────────────────────────────────────────── */
  nav: {
    items: [
      { href: "/#approach", label: "Mein Ansatz" },
      { href: "/#expeditions", label: "Expeditionen" },
      { href: "/#stories", label: "Geschichten" },
      { href: "/#journal", label: "Journal" },
      { href: "/#preparation", label: "Vorbereitung" },
      { href: "/#connect", label: "Kontakt" },
    ],
    toggleMenu: "Menü umschalten",
    switchToDay: "Zum Tagmodus wechseln",
    switchToNight: "Zum Nachtmodus wechseln",
    dayMode: "Tagmodus",
    nightMode: "Nachtmodus",
    adminLogin: "Als Admin anmelden",
  },

  /* ── Hero ──────────────────────────────────────────────────────── */
  hero: {
    eyebrow: "Geführt von Erfahrung. Inspiriert von der Natur.",
    headingLine1: "Berge",
    headingLine2: "formen uns.",
    accentLine1: "Ich begleite Sie",
    accentLine2: "auf Ihrem Weg.",
    body:
      "Ich glaube an kleine Gruppen, echte Begegnungen und Erlebnisse, die lange nachwirken, wenn der Berg längst hinter uns liegt.",
    myStory: "Meine Geschichte",
    portraitAlt: "Norbert, IFMGA-Bergführer",
    trust: [
      {
        icon: "mountain",
        title: "Tiefes Wissen",
        description: "Jahre in den Bergen, bei allen Bedingungen.",
      },
      {
        icon: "heart",
        title: "Der Mensch zuerst",
        description:
          "Ihre Sicherheit, Ihre Entwicklung und Ihr Erlebnis stehen an erster Stelle.",
      },
      {
        icon: "leaf",
        title: "Respekt vor der Natur",
        description: "Wir hinterlassen keine Spuren und gehen mit Demut.",
      },
    ],
  },

  /* ── Quote banner ──────────────────────────────────────────────── */
  quote: {
    line1: "Die Berge belohnen keine Geschwindigkeit,",
    line2: "sie zeigen sich denen, die präsent sind.",
    attribution: "— NORBERT",
    role: "IFMGA-Bergführer",
  },

  /* ── Expeditions section ───────────────────────────────────────── */
  expeditions: {
    eyebrow: "Expeditionen",
    headingLine1: "Reisen mit",
    headingLine2: "Sinn.",
    body:
      "Jede Expedition entsteht mit Absicht. Von ikonischen Gipfeln bis zu verborgenen Zielen geht es bei jedem Abenteuer um mehr als den Gipfel.",
    exploreAll: "Alle Expeditionen entdecken",
    scrollerLabel: "Weitere Expeditionen",
    scrollerLabelBack: "Vorherige Expeditionen",
  },

  expeditionCard: {
    days: "{days} Tage",
  },

  regions: {
    ALPS: "ALPEN",
    AUSTRIA: "ÖSTERREICH",
    NORWAY: "NORWEGEN",
    PATAGONIA: "PATAGONIEN",
    ALASKA: "ALASKA",
  },

  difficulty: {
    Easy: "Leicht",
    Moderate: "Mittel",
    Advanced: "Anspruchsvoll",
  },

  /* ── Philosophy ────────────────────────────────────────────────── */
  philosophy: {
    eyebrow: "Jenseits des Gipfels",
    headingLine1: "Es geht um",
    headingLine2: "mehr als den",
    headingLine3: "Gipfel.",
  },

  /* ── Credentials ───────────────────────────────────────────────── */
  credentials: {
    eyebrow: "Qualifikationen",
    headingLine1: "Berufliche",
    headingLine2: "Qualifikationen.",
    body:
      "Jede Zertifizierung wurde in Jahren der Praxis in den Bergen erworben — in Europa, in Kanada und darüber hinaus.",
    activeCertifications: "Aktive Zertifizierungen",
  },

  /* ── Preparation / guide information ───────────────────────────── */
  guideInfo: {
    eyebrow: "Vorbereitung",
    headingLine1: "Bereit für",
    headingLine2: "die Berge.",
    body:
      "Sicherheit und Vorbereitung stehen still hinter jeder Reise. So bleibe ich bereit — und so machen wir Sie bereit — lange bevor wir den Ausgangspunkt erreichen.",
    difficultyScale: "Schwierigkeitsskala der Reisen",
    beforeYourTrip: "Vor Ihrer Reise",
    preTripForms: [
      {
        href: "/waiver",
        label: "Haftungserklärung unterzeichnen",
        description:
          "Sobald Sie sich für eine Reise angemeldet haben, ist dies der nächste Schritt. Jeder Gast unterzeichnet vor dem Aufbruch eine Risikoerklärung — einschließlich des Prinzips der Eigenverantwortung.",
      },
      {
        href: "/skill-assessment",
        label: "Selbsteinschätzung",
        description:
          "Eine kurze Selbsteinschätzung Ihrer Erfahrung und Fitness, damit ich Sie der richtigen Expedition zuordnen und mich gut darauf vorbereiten kann.",
      },
      {
        href: "/equipment",
        label: "Ausrüstungsliste ansehen",
        description:
          "Die vollständige Ausrüstungscheckliste für Skitour und Skihochtour — was zwingend notwendig ist, was empfohlen wird und was man leihen kann.",
      },
    ],
  },

  /* ── Journal section ───────────────────────────────────────────── */
  journal: {
    eyebrow: "Journal",
    headingLine1: "Geschichten aus",
    headingLine2: "den Bergen.",
    body:
      "Gedanken, Lektionen und Momente, die mir bleiben — und die vielleicht Ihren eigenen Weg inspirieren.",
    readJournal: "Journal lesen",
    scrollerLabel: "Weitere Beiträge",
    scrollerLabelBack: "Vorherige Beiträge",
    readTime: "{minutes} Min. Lesezeit",
    backToJournal: "Zurück zum Journal",
    writtenBy: "Aufgezeichnet von {name}",
    sampleNote: "Beispieleintrag — echte Geschichten nehmen ihren Platz ein.",
    readStory: "Geschichte lesen",
    relatedJourney: "Zur Reise",
  },

  /* ── Mountain conditions ───────────────────────────────────────── */
  conditions: {
    eyebrow: "Bergbedingungen",
    scrollerLabel: "Weitere Orte",
    scrollerLabelBack: "Vorherige Orte",
    heading: "Aktuelle Bedingungen",
    liveDataPrefix: "Live-Daten aus dem Wettermodell",
    attribution: "Wetterdaten von Open-Meteo.com",
    licence: "CC BY 4.0",
    disclaimer:
      "Ein Prognosemodell, keine Beobachtung der Schneedecke. Prüfen Sie vor dem Aufbruch immer den Lawinenlagebericht.",
    snow: "Schnee",
    wind: "Wind",
    avalanche: "Lawine",
    officialBulletin: "Offizieller Lagebericht — {region}",
    noBulletin: "Kein öffentlicher Lawinenlagebericht",
    noBulletinHint: "Verlassen Sie sich auf den Pistendienst und lokale Beratung.",
    loading: "Live-Bedingungen werden geladen…",
    noReading: "Kein Messwert verfügbar",
    unavailable: "Live-Bedingungen nicht verfügbar",
    retry: "Erneut versuchen",
    pastUnavailable: "Letzte 24 Std. nicht verfügbar",
    pastSnow: "{amount} modelliert, letzte 24 Std.",
    pastNone: "Kein Schnee modelliert, letzte 24 Std.",
    nextUnavailable: "Nächste 24 Std. nicht verfügbar",
    nextSnow: "{amount} vorhergesagt, nächste 24 Std.",
    nextNone: "Kein Schnee vorhergesagt, nächste 24 Std.",
    localTime: "{time} Ortszeit",
    delayed: "Verzögert",
    relative: {
      justNow: "gerade eben",
      oneMinute: "vor 1 Minute",
      minutes: "vor {count} Minuten",
      oneHour: "vor 1 Stunde",
      hours: "vor {count} Stunden",
      oneDay: "vor 1 Tag",
      days: "vor {count} Tagen",
    },
  },

  /* ── Destination globe ─────────────────────────────────────────── */
  map: {
    heading: "Wo ich führe",
    hint: "Zum Drehen ziehen — illustrative Karte, nicht zur Navigation",
    globeLabel:
      "Globus mit {count} markierten Führungsregionen. Er lässt sich zum Drehen ziehen; die Liste daneben gibt dieselben Informationen als Text.",
    approximateCentre: "ungefährer Mittelpunkt",
    noExpeditions: "Hier ist noch keine Expedition gelistet.",
    liveReport: "Der Live-Bericht oben bezieht sich auf {location}.",
    cardinal: { north: "N", south: "S", east: "O", west: "W" },
    regions: {
      alaska: "Alaska",
      alps: "Alpen",
      austria: "Österreich",
      norway: "Norwegen",
      patagonia: "Patagonien",
    },
  },

  /* ── Useful resources ──────────────────────────────────────────── */
  resources: {
    eyebrow: "Nützliche Ressourcen",
    headingLine1: "Wichtige Werkzeuge",
    headingLine2: "für die Vorbereitung.",
    body:
      "Eine ausgewählte Sammlung von Diensten, auf die ich mich bei der Planung und Beobachtung jeder Expedition verlasse.",
    visit: "Ressource öffnen",
    logoAlt: "Logo von {name}",
  },

  /* ── Trusted partners ──────────────────────────────────────────── */
  partners: {
    eyebrow: "Vertraute Partner",
    headingLine1: "Partner, die",
    headingLine2: "unsere Maßstäbe teilen.",
    body:
      "Jeder Partner wurde aus demselben Grund gewählt, aus dem ich meine Routen wähle — kompromisslose Qualität und gemeinsame Werte.",
    visit: "Besuchen",
    logoAlt: "Logo von {name}",
  },

  /* ── FAQ ───────────────────────────────────────────────────────── */
  faq: {
    eyebrow: "FAQ",
    headingLine1: "Häufige",
    headingLine2: "Fragen.",
  },

  /* ── Closing call to action ────────────────────────────────────── */
  cta: {
    eyebrow: "Bereit, wenn Sie es sind",
    heading: "Schaffen wir gemeinsam etwas Unvergessliches.",
    getInTouch: "Kontakt aufnehmen",
  },

  /* ── Footer ────────────────────────────────────────────────────── */
  footer: {
    tagline: "Zuhause in den Alpen. Weltweit unterwegs.",
    instagram: "Instagram",
    email: "E-Mail",
    whatsapp: "WhatsApp",
    privacy: "Datenschutzerklärung",
    imprint: "Impressum",
    certified: "IFMGA-zertifiziert",
  },

  /* ── Standalone pages ──────────────────────────────────────────── */
  pages: {
    expeditions: {
      eyebrow: "Expeditionen",
      title: "Reisen mit Sinn.",
      subtitle:
        "Eine wachsende Sammlung geführter Reisen. Eine Karte öffnet den Bericht — zuerst die Fakten, dann die Tage.",
      backToExpeditions: "Zurück zu den Expeditionen",
      factsHeading: "Auf einen Blick",
      sampleNote:
        "Beispiel-Reisebericht — das Layout ist echt; die Tage werden geschrieben, wenn der Guide sie liefert.",
      enquire: "Diese Reise anfragen",
      relatedStory: "Die Tourennotizen lesen",
    },
    journal: {
      eyebrow: "Journal",
      title: "Geschichten aus den Bergen.",
      subtitle:
        "Tourennotizen, Lektionen und stille Gedanken aus den gemeinsamen Wochen.",
      loadingStory: "Geschichte wird geladen…",
      storyNotFound: "Geschichte nicht gefunden",
      storyLoadError: "Die Geschichte konnte nicht geladen werden.",
    },
    imprint: {
      eyebrow: "Rechtliches",
      title: "Impressum",
      subtitle: "Rechtliche Angaben und Kontaktdaten.",
      placeholder:
        "Platzhalterinhalt — die endgültigen Impressumsangaben werden vom Kunden bereitgestellt und hier veröffentlicht.",
      nameLine: "Norbert — IFMGA-Bergführer",
      locationLine: "Zuhause in den Alpen. Weltweit unterwegs.",
      pending:
        "Vollständiger Firmenname, Geschäftsanschrift, Umsatzsteuer-Identifikationsnummer und zuständige Aufsichtsbehörde werden vor dem Launch hier aufgeführt.",
      termsHeading: "Allgemeine Geschäftsbedingungen",
    },
    equipment: {
      eyebrow: "Vorbereitung",
      title: "Ausrüstungsliste",
      subtitle: "Was Sie mitbringen und was gestellt wird.",
    },
    privacy: {
      eyebrow: "Rechtliches",
      title: "Datenschutzerklärung",
      subtitle: "Wie Ihre Daten behandelt werden.",
      placeholder:
        "Platzhalterinhalt — die endgültige Datenschutzerklärung wird vom Kunden bereitgestellt und hier veröffentlicht.",
      usage:
        "Alle Angaben, die Sie über die Formulare dieser Website teilen, werden ausschließlich dazu verwendet, Ihre Anfrage zu beantworten und Ihre Reise zu planen. Sie werden niemals verkauft oder an Dritte weitergegeben.",
      pending:
        "Die vollständige Erklärung — zu Speicherung, Aufbewahrungsfristen, Cookies und Ihren Rechten — wird vor dem Launch auf dieser Seite ergänzt.",
    },
  },

  /* ── Forms ─────────────────────────────────────────────────────── */
  forms: {
    shared: {
      honeypotLabel: "Dieses Feld bitte leer lassen",
      sending: "Wird gesendet…",
      networkError:
        "Der Server konnte nicht erreicht werden. Bitte prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
      invalidResponse:
        "Der Server hat eine unerwartete Antwort gesendet. Bitte versuchen Sie es erneut.",
      unknownError:
        "Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.",
    },

    contact: {
      eyebrow: "Kontakt",
      title: "Schreiben Sie mir.",
      subtitle:
        "Eine Reise, die Sie planen — oder eine Rückmeldung nach einer gemeinsamen Tour. Ich antworte in der Regel innerhalb von 48 Stunden.",
      intentLabel: "Worum geht es?",
      intentEnquiry: "Eine Reise, die ich plane",
      intentFeedback: "Feedback zu einer vergangenen Reise",
      writeDirectly: "Direkt schreiben",
      replyPromise: "Ich antworte in der Regel innerhalb von 48 Stunden.",
      quotesHeading: "Stimmen früherer Gäste",
    },

    register: {
      eyebrow: "Anmeldung",
      title: "Sichern Sie sich Ihren Platz.",
      subtitle:
        "Erzählen Sie mir ein wenig über sich und über die Reise, die Ihnen vorschwebt. Ich antworte in der Regel innerhalb von 48 Stunden.",
      name: "Vollständiger Name",
      namePlaceholder: "Ihr Name",
      email: "E-Mail",
      emailPlaceholder: "sie@beispiel.com",
      phone: "Telefon",
      phonePlaceholder: "Optional",
      expedition: "Bevorzugte Expedition",
      expeditionPlaceholder: "Expedition wählen",
      expeditionUndecided: "Unentschlossen / Beratung erwünscht",
      dates: "Wunschtermin",
      datesHint: "Ungefähre Angaben genügen.",
      datesPlaceholder: "z. B. Ende Februar 2026",
      group: "Gruppengröße",
      groupPlaceholder: "Gruppengröße wählen",
      groupOptions: [
        { value: "Just me", label: "Nur ich" },
        { value: "2 people", label: "2 Personen" },
        { value: "3–4 people", label: "3–4 Personen" },
        { value: "5 or more", label: "5 oder mehr" },
      ],
      experience: "Erfahrungsstufe",
      experiencePlaceholder: "Stufe wählen",
      experienceOptions: [
        { value: "New to the mountains", label: "Neu in den Bergen" },
        { value: "Some experience", label: "Etwas Erfahrung" },
        { value: "Experienced", label: "Erfahren" },
        { value: "Very experienced", label: "Sehr erfahren" },
      ],
      message: "Sonst noch etwas?",
      messageHint: "Ziele, Fragen oder alles, was ich wissen sollte.",
      messagePlaceholder: "Erzählen Sie mir, was Sie sich erhoffen…",
      consent: "Norbert darf mich zu dieser Anfrage kontaktieren.",
      submit: "Anmeldung absenden",
    },

    feedback: {
      eyebrow: "Feedback",
      title: "Teilen Sie Ihr Erlebnis.",
      subtitle:
        "Ihre Rückmeldungen helfen mir, jede Reise weiter zu verbessern. Danke, dass Sie sich einen Moment Zeit nehmen.",
      name: "Name",
      namePlaceholder: "Ihr Name (optional)",
      email: "E-Mail",
      emailPlaceholder: "Optional",
      expedition: "Welche Expedition?",
      expeditionPlaceholder: "Expedition wählen",
      expeditionGeneral: "Allgemeines Feedback",
      rating: "Gesamterlebnis",
      ratingPlaceholder: "Bewertung wählen",
      ratingOptions: [
        { value: "Excellent", label: "Ausgezeichnet" },
        { value: "Very good", label: "Sehr gut" },
        { value: "Good", label: "Gut" },
        { value: "Fair", label: "Befriedigend" },
        { value: "Poor", label: "Schlecht" },
      ],
      positives: "Was lief gut?",
      positivesPlaceholder: "Die Momente, die Ihnen geblieben sind…",
      improvements: "Was könnte besser sein?",
      improvementsPlaceholder: "Alles, was ich verbessern könnte…",
      recommend: "Würden Sie eine Reise mit Norbert weiterempfehlen?",
      recommendPlaceholder: "Antwort wählen",
      recommendOptions: [
        { value: "Yes, definitely", label: "Ja, auf jeden Fall" },
        { value: "Probably", label: "Wahrscheinlich" },
        { value: "Not sure", label: "Nicht sicher" },
        { value: "No", label: "Nein" },
      ],
      testimonial:
        "Mein Feedback darf als anonyme Referenz veröffentlicht werden.",
      submit: "Feedback senden",
    },

    waiver: {
      eyebrow: "Haftungserklärung",
      title: "Risikoerklärung.",
      subtitle:
        "Diese wird erst benötigt, wenn Sie sich für eine Reise angemeldet haben. Ein klares Verständnis der Risiken hält in den Bergen alle sicher — bitte lesen und vervollständigen Sie die folgende Erklärung vor dem Aufbruch.",
      name: "Vollständiger Name der teilnehmenden Person",
      namePlaceholder: "Vollständiger amtlicher Name",
      dob: "Geburtsdatum",
      emergencyName: "Name des Notfallkontakts",
      emergencyNamePlaceholder: "Name des Kontakts",
      emergencyPhone: "Telefon des Notfallkontakts",
      emergencyPhonePlaceholder: "Telefonnummer des Kontakts",
      medical: "Gesundheitliche Beeinträchtigungen",
      medicalHint:
        "Allergien, Medikamente, Verletzungen — alles, was für Ihre Sicherheit relevant ist.",
      medicalPlaceholder: "Leer lassen, wenn nichts zutrifft.",
      acknowledgements: "Bestätigungen",
      acknowledgementsHint:
        "Jede Aussage muss bestätigt werden, bevor die Erklärung unterzeichnet werden kann.",
      acknowledgementItems: [
        "Mir ist bewusst, dass Bergsteigen und Skitouren mit Risiken verbunden sind, einschließlich Verletzungen.",
        "Ich verpflichte mich, den Anweisungen und Entscheidungen des Bergführers jederzeit zu folgen.",
        "Ich bestätige, für diese Reise über eine gültige Reise- und Bergrettungsversicherung zu verfügen.",
        "Ich habe alle relevanten gesundheitlichen Beeinträchtigungen oben angegeben.",
        "Ich anerkenne das Prinzip der EIGENVERANTWORTUNG in den Bergen und werde mich entsprechend verhalten.",
      ],
      signature: "Unterschrift (vollständigen Namen eingeben)",
      signatureHint:
        "Geben Sie Ihren vollständigen Namen genau so ein wie oben.",
      signaturePlaceholder: "Vollständigen Namen eingeben",
      date: "Datum",
      signing: "Wird unterzeichnet…",
      submit: "Erklärung unterzeichnen",
    },

    skill: {
      eyebrow: "Selbsteinschätzung",
      title: "Die passende Reise finden.",
      subtitle:
        "Eine kurze Selbsteinschätzung hilft mir, Sie der richtigen Expedition zuzuordnen und mich gut vorzubereiten. Es gibt keine falschen Antworten — Ehrlichkeit hält alle sicher.",
      name: "Vollständiger Name",
      namePlaceholder: "Ihr Name",
      email: "E-Mail",
      emailPlaceholder: "sie@beispiel.com",
      ability: "Ski- und Bergsteigerkönnen",
      abilityPlaceholder: "Können wählen",
      abilityOptions: [
        { value: "Beginner", label: "Anfänger" },
        { value: "Intermediate", label: "Fortgeschritten" },
        { value: "Advanced", label: "Weit fortgeschritten" },
        { value: "Expert", label: "Experte" },
      ],
      years: "Jahre Erfahrung",
      yearsPlaceholder: "Erfahrung wählen",
      yearsOptions: [
        { value: "Less than 1 year", label: "Weniger als 1 Jahr" },
        { value: "1–3 years", label: "1–3 Jahre" },
        { value: "3–5 years", label: "3–5 Jahre" },
        { value: "5–10 years", label: "5–10 Jahre" },
        { value: "10+ years", label: "10+ Jahre" },
      ],
      avalanche: "Lawinenausbildung",
      avalanchePlaceholder: "Stufe wählen",
      avalancheOptions: [
        { value: "None", label: "Keine" },
        { value: "AST 1 / equivalent", label: "AST 1 / gleichwertig" },
        { value: "AST 2 / equivalent", label: "AST 2 / gleichwertig" },
        { value: "Professional", label: "Professionell" },
      ],
      elevation: "Komfortable Höhenmeter pro Tag",
      elevationPlaceholder: "Bereich wählen",
      elevationOptions: [
        { value: "Up to 500 m", label: "Bis 500 m" },
        { value: "500–1000 m", label: "500–1000 m" },
        { value: "1000–1500 m", label: "1000–1500 m" },
        { value: "1500 m or more", label: "1500 m oder mehr" },
      ],
      fitness: "Aktuelle Fitness",
      fitnessPlaceholder: "Fitness wählen",
      fitnessOptions: [
        { value: "Building up", label: "Im Aufbau" },
        { value: "Moderate", label: "Mittel" },
        { value: "Good", label: "Gut" },
        { value: "Very good", label: "Sehr gut" },
      ],
      technicalSkills: "Technische Fähigkeiten",
      technicalSkillsHint: "Kreuzen Sie alles an, womit Sie vertraut sind.",
      technicalSkillItems: [
        "Sicher im Umgang mit Steigeisen",
        "Pickelbremse (Selbstrettung)",
        "Gletscherbegehung am Seil",
        "Skitouren / Aufstieg mit Fellen",
        "Lawinengelände lesen",
      ],
      notes: "Sonst noch etwas zu Ihrer Erfahrung?",
      notesPlaceholder: "Jüngste Touren, Verletzungen, Ziele…",
      submit: "Einschätzung absenden",
    },
  },

  /* ── Chat-Assistent ────────────────────────────────────────────── */
  chat: {
    openLabel: "Fragen zu den Expeditionen stellen",
    closeLabel: "Assistenten schließen",
    panelLabel: "Website-Assistent",
    title: "Den Bergführer fragen",
    subtitle: "Antworten aus den Inhalten dieser Website",
    resetLabel: "Neues Gespräch beginnen",
    intro:
      "Fragen Sie nach den Expeditionen, der Ausrüstung oder der Vorbereitung. Termine, Preise und alles Persönliche beantwortet Norbert direkt über das Anfrageformular.",
    openers: [
      "Welche Expedition passt zu mir?",
      "Welche Ausrüstung brauche ich?",
      "Wie bereite ich mich vor?",
    ],
    inputLabel: "Ihre Frage",
    placeholder: "Eine Frage stellen…",
    sendLabel: "Senden",
    errors: {
      generic: "Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.",
      unreachable: "Der Assistent ist nicht erreichbar. Bitte prüfen Sie Ihre Verbindung.",
      unanswered: "Der Assistent konnte gerade nicht antworten. Bitte versuchen Sie es erneut.",
    },
  },
};
