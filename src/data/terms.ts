import type { Locale } from "@/i18n/config";

/*
 * ─────────────────────────────────────────────────────────────
 * GENERAL TERMS AND CONDITIONS (GTC)
 * Final content supplied by the client, for Dr. Norbert Hölzl,
 * licensed mountain and ski guide. Governed by Austrian law.
 * Source was a numbered PDF; page-break artifacts (running footer,
 * stray page-number digits mid-sentence) have been removed and
 * wrapped lines rejoined, but the wording itself is unchanged.
 * Rendered on the Imprint page, below the business/contact details.
 * ─────────────────────────────────────────────────────────────
 */
export interface TermsSection {
  id: string;
  heading: string;
  /** Paragraphs, rendered in order. When `list` is set, it is rendered
   *  between `body[0]` and the remaining paragraphs. */
  body: string[];
  list?: string[];
}

const en: TermsSection[] = [
  {
    id: "scope",
    heading: "1. Scope of application, content of services",
    body: [
      "The mountain and ski guide provides his services exclusively on the basis of the following General Terms and Conditions (GTC). These apply to all legal relationships between the mountain and ski guide and the guests, even if no express reference is made to them. The mountain and ski guide contract covers all obligations as a mountain and ski guide to guide a guest on a particular tour. In return, the guest undertakes to pay the fee, unless the service has expressly been agreed to be free of charge. The requirements set out in the programmes or tour descriptions must be met by the participant. Each guest is personally responsible for the condition and maintenance of any equipment they bring themselves, as well as for their own state of health. So that the suitability of the individual guest for the planned tour can be assessed, the guest undertakes to provide truthful information to the mountain and ski guide. Under his statutory obligation, the mountain and ski guide must satisfy himself before the start of a tour that the guests are adequately equipped in accordance with the requirements. The mountain and ski guide reserves the right to refuse to guide persons who are inadequately equipped or who are evidently not equal to the difficulties of the planned undertaking. In such a case there is no entitlement to a refund of the fee. Despite the best tour planning and guiding, no unconditional guarantee of success can be given for reaching the planned objective of the programme or the summit. Decisions on the choice between several route variants, on continuing or abandoning the tour, on the taking of breaks and their length, and on carrying and using items of equipment (in particular rope, crampons, ski crampons, ice axe, etc.) rest solely with the mountain and ski guide. No claims for compensation may be asserted in respect of tours that do not take place for safety reasons (such as rockfall and icefall, avalanches, falls, sudden changes in the weather, etc.) or through the fault of the participant. Loss of rental equipment, or the cost of repairing damage to it beyond normal wear and tear, must be compensated by the participant. In view of the particular responsibility for the correct conduct of the tour, guests undertake, upon conclusion of the mountain and ski guide contract, to comply with the instructions given by the mountain and ski guide in his capacity as the responsible and expert leader of the tour. Should these be ignored by the guests, the mountain and ski guide cannot be held responsible for any consequences arising from this.",
    ],
  },
  {
    id: "contract-conclusion",
    heading: "2. Conclusion of the contract",
    body: [
      "The mountain and ski guide contract between the guest and the mountain and ski guide comes into effect once agreement has been reached on the essential elements of the contract (objective/purpose of the undertaking, fee, date and number of persons to be guided, etc.). The booking may be made in writing or orally. Telephone bookings are legally binding. If several participants register at the same time, the person making the registration is liable for payment of the invoiced amount. Acting in one's own name is presumed. In all other respects, where a mountain and ski guide contract is concluded for leading a mountain tour with several persons, all guests are jointly and severally liable for the fee. The mountain and ski guide reserves the right to modify, restrict or extend the training and tour programme at any time on account of unforeseeable circumstances. Because of the dependence on weather conditions or other unforeseeable circumstances, the originally planned course of the tour cannot always be guaranteed. A deposit of 30% is payable on registration; the balance must be received in the specified account no later than 20 days before the start of the tour, free of deductions and charges. In exceptional cases, and only with the express consent of the mountain and ski guide, payment in cash on site before the start of the tour may also be agreed.",
    ],
  },
  {
    id: "change-of-guest",
    heading: "3. Change in the person of the guest",
    body: [
      "If the guest is prevented from starting the undertaking, they may transfer the contractual relationship to another person, provided that this person meets all the conditions for participation and the transfer is notified to the mountain and ski guide within a reasonable period before the date of departure. The transferor and the transferee are jointly and severally liable for any outstanding payment and, where applicable, for any additional costs arising from the transfer. The mountain and ski guide may refuse the transfer on objectively justified grounds.",
    ],
  },
  {
    id: "minimum-participants",
    heading: "4. Minimum number of participants",
    body: [
      "As a matter of principle, all events can only be run if the stated minimum number of participants is reached. If this is not the case, the mountain and ski guide is entitled to withdraw from the contract up to 7 days before the start of the event. Any fee already paid will be refunded in full. If the guest nevertheless insists on the event being held, a new offer at a newly calculated price may be submitted. If the guest agrees to the newly calculated price, a new contract comes into effect. However, the mountain and ski guide is under no obligation to run the event again.",
    ],
  },
  {
    id: "insurance",
    heading: "5. Insurance",
    body: [
      "The mountain and ski guide holds the statutory third-party liability insurance. Any private insurance (e.g. accident insurance) in connection with the planned tours must be taken out by the guests themselves. In this context, attention is drawn to the fact that helicopter or mountain rescue operations can incur very high costs, which as a rule are not covered by the competent social insurance institutions and must therefore be paid by the guest concerned. Taking out rescue cost insurance is therefore expressly recommended. In principle, no cancellation insurance is in place. The guest is responsible, at their own expense, for complying with any passport, visa, customs, currency and health regulations.",
    ],
  },
  {
    id: "warranty",
    heading: "6. Warranty",
    body: [
      "If services are not provided or are provided defectively, the guest has a warranty claim. The guest agrees that, instead of their claim to rescission of the contract or a price reduction, a service free of defects will be provided within a reasonable period, where this is possible. In order for remedial action to be taken during the ongoing mountain tour, the guest is in any event obliged to notify the mountain and ski guide. If a disruption to performance originates in the guest's own sphere, for example an impairment of health (e.g. acclimatising to altitude too slowly, insufficient fitness, or similar), the guest cannot derive any claims from this.",
    ],
  },
  {
    id: "damages",
    heading: "7. Damages",
    body: [
      "In the event of a culpable breach of an obligation arising from the contractual relationship, and where all other statutory conditions are met, the mountain and ski guide is liable to the guests for compensation for the resulting damage within the scope of the statutorily required third-party liability insurance for personal injury, property damage and financial loss. The mountain and ski guide is not liable in cases of slight negligence. Claims for compensation on the grounds of loss of enjoyment of a holiday are likewise excluded. Any compensation is limited in amount to the sum insured under the third-party liability insurance in force at that time. Apart from the statutory grounds for liability, guests take part in the mountain tours at their own risk. A considerable degree of prudence is therefore expected of every guest. The mountain and ski guide cannot accept responsibility for accidents, damage or other irregularities resulting from the materialisation of alpine hazards (such as the risk of falling, altitude sickness, cold injuries, avalanche danger, falling into a crevasse, rockfall). The guest expressly accepts this upon registration. All events are prepared and led to the best of our knowledge and belief. No guarantee can be given for reaching summits or for fulfilling subjectively imagined travel goals. It is in the nature of such an event that a certain residual risk and uncertainty remains for the guest. Appropriate preparation for the tour through endurance training, suitable technical training and personal prudence reduces the risk of accidents and is therefore strongly recommended to every guest as a matter of principle.",
    ],
  },
  {
    id: "withdrawal-by-guest",
    heading: "8. Withdrawal from the contract",
    body: [
      "The guest has the right to withdraw from the contract in writing at any time. If cancellation is made no later than 90 days before the start of the programme, no costs are incurred. In the event of cancellation at a later point in time, the following costs arise:",
      "In addition, any cancellation costs charged by hotels, huts, etc. must be borne by the participant. Taking out cancellation insurance is recommended. If the place released by the withdrawal can be resold, no costs arise. Changes of date are treated as a cancellation and a new registration. Should a guest fail to appear at the agreed starting point of the tour, or if the start of the tour is missed owing to negligence on the part of the guest or for a reason caused by force majeure, the mountain and ski guide may retain 75% of the guiding fee plus any expenses.",
    ],
    list: [
      "from 89 days before the start of the tour: 10% of the fee, but at least EUR 50 as an administration fee",
      "60th to 40th day before the start of the tour: 25%",
      "39th to 20th day before the start of the tour: 50%",
      "from the 19th day before the start of the tour: 75%",
      "from 24 hours before the start: 100% of the respective fee",
    ],
  },
  {
    id: "withdrawal-by-guide-before",
    heading: "9. Withdrawal by the mountain and ski guide before the start",
    body: [
      "If the mountain and ski guide has to withdraw from the contract because of unusual and unforeseeable events over which he had no influence whatsoever, and whose consequences could not have been avoided even with all due care, the guest must reimburse the expenses incurred to date. Such events include, for example, official orders, strikes, war or warlike conditions, natural disasters, epidemics, weather and avalanche conditions, etc. The part of the guiding fee that exceeds the reimbursement of expenses will be refunded.",
    ],
  },
  {
    id: "withdrawal-by-guide-after",
    heading: "10. Withdrawal by the mountain and ski guide after the start of the trip",
    body: [
      "The mountain and ski guide is released from the obligation to provide his services if, in the course of a tour, a guest persistently disrupts the conduct of the undertaking through improper or grossly careless behaviour, notwithstanding a warning, or endangers others. In this case the guest is liable to pay damages to the mountain and ski guide, in so far as the guest is at fault. In such a case the guiding fee will not be refunded.",
    ],
  },
  {
    id: "contract-amendments",
    heading: "11. Amendments to the contract",
    body: [
      "The mountain and ski guide reserves the right to increase the fee confirmed with the booking for reasons beyond the control of the mountain and ski guide, provided that the date falls more than three months after the conclusion of the contract. Such reasons include, for example, changes in any transport and ascent costs or in the exchange rates applicable to the conduct of the tour. Changes to the programme due to sudden changes in the weather, other alpine hazards as well as insufficient fitness of individual guests and other circumstances remain reserved on all tours. Under the applicable Mountain and Ski Guide Act, the mountain and ski guide is obliged to abandon a mountain tour if unforeseeable special circumstances arise in which the physical safety of his guests appears to be at risk. Guests may therefore not assert any claims for compensation against the mountain and ski guide arising from these circumstances. In this respect, the decision must be based on the weakest guest, and the remaining guests share the same fate for the undertaking. For mountain and ski guides only – not for alpine schools: the principle of personal performance of the guiding contract applies. Should the guide be prevented from performing for important reasons (for example illness, a death in the family, or similar), the mountain and ski guide is entitled to transfer the guiding activity to a third party. The guest expressly agrees to this possibility of transfer. In such a case, liability is limited to any fault in the selection of that third party.",
    ],
  },
  {
    id: "third-party-information",
    heading: "12. Provision of information to third parties",
    body: [
      "Information about the names of guests and their whereabouts will not be given to third parties, even in urgent cases, unless the guests have expressly requested that such information be provided. Costs arising from the transmission of urgent messages are borne by the traveller.",
    ],
  },
  {
    id: "data-protection",
    heading: "13. Data protection and advertising",
    body: [
      "The mountain and ski guide is entitled to process and store personal data within the framework of performing the contract and for purposes arising from the contract. Furthermore, upon booking the guest expressly consents to personal data being passed on to course leaders, participants and the accommodation provider. By taking part in an event, the participant consents to videos and photographs taken of them during the undertaking being used for advertising purposes by the mountain and ski guide.",
    ],
  },
  {
    id: "final-provisions",
    heading: "14. Final provisions",
    body: [
      "Austrian law applies, to the exclusion of its conflict-of-law rules. Should individual provisions of the contract with the guest, including these General Terms and Conditions, be or become wholly or partly invalid, the validity of the remaining provisions shall not be affected thereby. The wholly or partly invalid provision shall be replaced by a provision that comes as close as possible to the economic purpose of the invalid one.",
    ],
  },
];

const de: TermsSection[] = [
  {
    id: "scope",
    heading: "1. Geltungsbereich, Leistungsinhalt",
    body: [
      "Der Berg- & Skiführer erbringt seine Leistungen ausschließlich auf der Grundlage der nachfolgenden Allgemeinen Geschäftsbedingungen (AGB). Diese gelten für alle Rechtsbeziehungen zwischen dem Berg- & Skiführer und den Gästen, selbst wenn nicht ausdrücklich auf sie Bezug genommen wird. Der Berg- & Skiführervertrag umfasst alle Verpflichtungen als Berg- & Skiführer, einen Gast auf einer bestimmten Tour zu führen. Im Gegenzug verpflichtet sich dieser zur Zahlung des Honorars, sofern nicht ausdrücklich Unentgeltlichkeit vereinbart wurde. Die in den Programmen bzw. Tourenbeschreibungen genannten Voraussetzungen müssen vom Teilnehmer erfüllt werden. Für den Zustand und die Wartung etwaiger selbst mitgebrachter Ausrüstung sowie den eigenen Gesundheitszustand ist jeder Gast eigenverantwortlich. Zur Beurteilung der Eignung des einzelnen Gastes für die geplante Tour verpflichtet sich dieser zu wahrheitsgemäßen Angaben gegenüber dem Berg- & Skiführer. Aufgrund der gesetzlichen Verpflichtung hat sich der Berg- & Skiführer vor Antritt einer Tour davon zu überzeugen, dass die Gäste ausreichend und den Anforderungen entsprechend ausgerüstet sind. Der Berg- & Skiführer behält sich das Recht vor, die Führung von Personen abzulehnen, die mangelhaft ausgerüstet oder augenscheinlich den Schwierigkeiten der geplanten Unternehmung nicht gewachsen sind. In diesem Fall besteht kein Anspruch auf Rückerstattung des Honorars. Trotz bester Tourenplanung und Führung kann keine uneingeschränkte Erfolgsgarantie für das Erreichen des geplanten Programmziels oder Gipfels abgegeben werden. Entscheidungen hinsichtlich der Auswahl zwischen mehreren Routenvarianten, über Fortsetzung und Abbruch der Tour, hinsichtlich der Einschaltung von Pausen und deren Längen sowie die Entscheidung hinsichtlich der Mitnahme und des Einsatzes von Ausrüstungsgegenständen (vor allem von Seil, Steigeisen, Harscheisen, Pickel, usw.) obliegen alleinig dem Berg- & Skiführer. Für aus Sicherheitsgründen (wie Stein- und Eisschlag, Lawinen, Absturz, Wetterumschwünge usw.) oder durch die Schuld des Teilnehmers unterbliebene Touren können keine Ersatzansprüche geltend gemacht werden. Schäden aus Verlust oder Reparaturkosten von Beschädigungen an der Leihausrüstung, die über normale Abnützung hinausgehen, sind vom Teilnehmer zu ersetzen. Aufgrund der besonderen Verantwortung für die richtige Durchführung der Tour verpflichten sich die Gäste mit dem Abschluss des Berg- & Skiführervertrages, sich den Anordnungen des Berg- & Skiführers, die dieser in seiner Funktion als verantwortlicher und sachkundiger Leiter der Tour abgibt, zu unterwerfen. Sollten diese von den Gästen ignoriert werden, kann der Berg- & Skiführer für allfällige daraus entstehende Folgen nicht zur Verantwortung gezogen werden.",
    ],
  },
  {
    id: "contract-conclusion",
    heading: "2. Vertragsabschluss",
    body: [
      "Der Berg- & Skiführervertrag zwischen dem Gast und dem Berg- & Skiführer kommt zustande, wenn Übereinstimmung über die wesentlichen Vertragsbestandteile (Ziel/Zweck der Unternehmung, Honorar, Zeitpunkt und die Zahl der zu führenden Personen etc.) besteht. Die Buchung kann schriftlich oder mündlich erfolgen. Telefonische Buchungen sind rechtsverbindlich. Bei gleichzeitiger Anmeldung mehrerer Teilnehmer haftet derjenige für die Begleichung des Rechnungsbetrages, der die Anmeldung vornimmt. Es wird Handeln im eigenen Namen vermutet. Im Übrigen haften bei Abschluss eines Berg- & Skiführervertrages für die Leitung einer Bergtour mit mehreren Personen alle Gäste für den Honoraranspruch solidarisch zur ungeteilten Hand. Dem Berg- & Skiführer bleibt es vorbehalten, das Ausbildungs- und Tourenprogramm wegen unvorhersehbarer Umstände jederzeit abzuändern, einzuschränken oder zu erweitern. Aufgrund der Abhängigkeit von Wetterlagen oder anderen nicht vorhersehbaren Umständen kann der ursprünglich geplante Tourenverlauf nicht immer garantiert werden. Mit der Anmeldung ist eine Anzahlung von 30% zu leisten, die Restzahlung hat bis spätestens 20 Tage vor Tourantritt auf dem angegebenen Konto abzugs- und spesenfrei einzulangen. In Ausnahmefällen und nur unter ausdrücklichem Einverständnis des Berg- & Skiführers kann auch Barzahlung vor Ort vor Tourantritt vereinbart werden.",
    ],
  },
  {
    id: "change-of-guest",
    heading: "3. Wechsel in der Person des Gastes",
    body: [
      "Sofern der Gast gehindert ist, die Unternehmung anzutreten, kann er das Vertragsverhältnis auf eine andere Person übertragen, sofern diese alle Bedingungen für die Teilnahme erfüllt und die Übertragung dem Berg- & Skiführer binnen angemessener Frist vor dem Abreisetermin mitgeteilt wird. Der Überträger und der Erwerber haften für das noch unbeglichene Entgelt sowie gegebenenfalls für durch die Übertragung entstehende Mehrkosten solidarisch zur ungeteilten Hand. Ein Ablehnen der Übertragung durch den Berg- & Skiführer ist aus sachlich gerechtfertigten Gründen möglich.",
    ],
  },
  {
    id: "minimum-participants",
    heading: "4. Mindestteilnehmerzahl",
    body: [
      "Alle Veranstaltungen können grundsätzlich nur durchgeführt werden, wenn die angegebene Mindestteilnehmerzahl erreicht wird. Ist dies nicht der Fall, so ist der Berg- & Skiführer berechtigt, bis 7 Tage vor Veranstaltungsbeginn vom Vertrag zurückzutreten. Das bereits eingezahlte Honorar wird in voller Höhe rückerstattet. Wenn der Gast dennoch auf die Durchführung der Veranstaltung besteht, kann ein neues Angebot mit einem neu berechneten Preis unterbreitet werden. Sofern der Gast mit dem neu kalkulierten Preis einverstanden ist, kommt ein neuer Vertrag zustande. Eine Verpflichtung zur Neudurchführung der Veranstaltung seitens des Berg- & Skiführers besteht jedoch nicht.",
    ],
  },
  {
    id: "insurance",
    heading: "5. Versicherungen",
    body: [
      "Der Berg- & Skiführer verfügt über die gesetzlich vorgeschriebene Haftpflichtversicherung. Allfällige private Versicherungen (z. B. Unfallversicherung) im Zusammenhang mit den geplanten Touren sind von den Gästen selbst abzuschließen. Es wird in diesem Zusammenhang darauf hingewiesen, dass bei Hubschrauber- oder Bergrettungseinsätzen sehr hohe Kosten anfallen können, die von den zuständigen Sozialversicherungsträgern im Regelfall nicht übernommen werden und daher vom betroffenen Gast selbst zu bezahlen sind. Es wird daher der Abschluss einer Bergekostenversicherung ausdrücklich empfohlen. Es besteht grundsätzlich keine Rücktrittsversicherung. Der Gast ist selbst für die Einhaltung allfälliger Pass-, Visa-, Zoll-, Devisen- und Gesundheitsvorschriften auf seine Kosten verantwortlich.",
    ],
  },
  {
    id: "warranty",
    heading: "6. Gewährleistung",
    body: [
      "Der Gast hat bei nicht oder mangelhaft erbrachter Leistung einen Gewährleistungsanspruch. Der Gast erklärt sich damit einverstanden, dass ihm anstelle seines Anspruches auf Wandlung oder Preisminderung in angemessener Frist eine mangelfreie Leistung erbracht wird, sofern dies möglich ist. Zur Durchführung der Verbesserung während der laufenden Bergtour besteht jedenfalls eine Anzeigepflicht des Gastes an den Berg- & Skiführer. Ist eine Leistungsstörung in der Sphäre des Gastes begründet, wie beispielsweise eine Gesundheitsbeeinträchtigung (z. B. eine zu langsame Akklimatisation an die Höhe, mangelnde Kondition, u. dgl.), so kann der Gast daraus keine Ansprüche ableiten.",
    ],
  },
  {
    id: "damages",
    heading: "7. Schadenersatz",
    body: [
      "Im Falle der schuldhaften Verletzung einer aus dem Vertragsverhältnis obliegenden Pflicht ist der Berg- & Skiführer den Gästen gegenüber bei Vorliegen aller anderen gesetzlichen Voraussetzungen zum Ersatz der daraus entstandenen Schäden im Rahmen der gesetzlich verpflichtend abgeschlossenen Haftpflichtversicherung für Personen-, Sach- und Vermögensschäden verantwortlich. Der Berg- & Skiführer haftet nicht im Falle einer leichten Fahrlässigkeit. Ebenso ausgeschlossen sind Ersatzansprüche aus dem Titel der entgangenen Urlaubsfreude. Ein allfälliger Schadenersatz ist der Höhe nach mit der zu diesem Zeitpunkt bestehenden Haftpflichtversicherungssumme begrenzt. Von den gesetzlichen Haftungstatbeständen abgesehen nehmen die Gäste an den Bergtouren auf eigene Gefahr teil. Ein erhebliches Maß an Umsichtigkeit wird bei jedem Gast daher vorausgesetzt. Der Berg- & Skiführer kann keine Verantwortung bei Unglücksfällen, Schäden oder sonstigen Unregelmäßigkeiten, die sich aufgrund der Realisierung alpiner Gefahren (wie z. B. Absturzgefahr, Höhenkrankheit, Kälteschäden, Lawinengefahr, Spaltensturz, Steinschlag) ergeben, übernehmen. Dies wird vom Gast mit seiner Anmeldung ausdrücklich akzeptiert. Alle Veranstaltungen werden nach bestem Wissen und Gewissen vorbereitet und geführt. Für Gipfelerfolge oder Erfüllung subjektiv vorgestellter Reiseziele kann keine Garantie übernommen werden. Es liegt in der Natur der Veranstaltung, dass ein bestimmtes Restrisiko und eine Ungewissheit für den Gast bestehen bleibt. Eine entsprechende Tourenvorbereitung durch Ausdauersport, entsprechendes technisches Training und persönliche Umsichtigkeit mindert die Unfallgefahr und wird daher jedem Gast grundsätzlich dringend angeraten.",
    ],
  },
  {
    id: "withdrawal-by-guest",
    heading: "8. Rücktritt vom Vertrag",
    body: [
      "Der Gast hat das Recht, jederzeit schriftlich vom Vertrag zurückzutreten. Bei Abmeldung bis spätestens 90 Tage vor Programmbeginn entstehen keine Kosten. Bei Stornierung zu einem späteren Zeitpunkt entstehen folgende Kosten:",
      "Zusätzlich sind eventuelle Stornokosten von Hotels bzw. Hütten etc. vom Teilnehmer zu übernehmen. Es wird empfohlen, eine Rücktrittsversicherung abzuschließen. Kann der durch den Rücktritt freigewordene Platz weiterverkauft werden, entstehen keine Kosten. Terminänderungen gelten wie Stornierung und Neuanmeldung. Sollte ein Gast dem vereinbarten Ausgangspunkt der Tour fernbleiben oder wenn der Aufbruch zur Tour wegen einer dem Gast unterlaufenen Fahrlässigkeit oder auch durch einen durch höhere Gewalt verursachten Grund versäumt wird, können 75% des Führungshonorars zuzüglich etwaiger Spesen vom Berg- & Skiführer einbehalten werden.",
    ],
    list: [
      "ab 89 Tage vor Tourantritt: 10% vom Honorar, mindestens aber 50 Euro Bearbeitungsgebühr",
      "60. bis 40. Tag vor Tourantritt: 25%",
      "39. bis 20. Tag vor Tourantritt: 50%",
      "ab 19. Tage vor Tourantritt: 75%",
      "ab 24 Stunden vor Beginn: 100% des jeweiligen Honorars",
    ],
  },
  {
    id: "withdrawal-by-guide-before",
    heading: "9. Rücktritt des Berg- & Skiführers vor Antritt",
    body: [
      "Muss der Berg- & Skiführer aufgrund ungewöhnlicher und unvorhersehbarer Ereignisse, auf die er keinerlei Einfluss hatte und deren Folgen trotz Anwendung der gebotenen Sorgfalt nicht hätten vermieden werden können, vom Vertrag zurücktreten, so hat der Gast die bislang angefallenen Spesen zu ersetzen. Zu derartigen Ereignissen zählen etwa staatliche Anordnungen, Streiks, Krieg oder kriegsähnliche Zustände, Naturkatastrophen, Seuchen, Wetter- und Lawinenverhältnisse etc. Der über den Spesenersatz hinausgehende Teil des Führungshonorars wird rückerstattet.",
    ],
  },
  {
    id: "withdrawal-by-guide-after",
    heading: "10. Rücktritt seitens des Berg- & Skiführers nach Antritt der Reise",
    body: [
      "Der Berg- & Skiführer wird von der Leistungserbringung befreit, wenn ein Gast im Rahmen einer Tour durch ungebührliches sowie grob unvorsichtiges Verhalten die Durchführung der Unternehmung – ungeachtet einer Abmahnung – nachhaltig stört oder andere gefährdet. In diesem Fall ist der Gast, sofern ihn ein Verschulden trifft, dem Berg- & Skiführer gegenüber zum Schadenersatz verpflichtet. In einem solchen Fall wird das Führungshonorar nicht rückerstattet.",
    ],
  },
  {
    id: "contract-amendments",
    heading: "11. Änderungen des Vertrages",
    body: [
      "Der Berg- & Skiführer behält sich vor, das mit der Buchung bestätigte Honorar aus Gründen, die außerhalb des Einflusses des Berg- & Skiführers liegen, zu erhöhen, sofern der Termin mehr als drei Monate nach dem Vertragsabschluss liegt. Derartige Gründe sind etwa Änderungen allfälliger Beförderungs- und Besteigungskosten oder der für die Durchführung der Tour anzuwendenden Wechselkurse. Programmänderungen durch Wetterumschwünge, sonstige alpine Gefahren sowie Konditionsschwächen der einzelnen Gäste und Sonstiges bleiben bei allen Touren vorbehalten. Nach geltendem Berg- und Schiführergesetz ist der Berg- & Skiführer zum Abbruch einer Bergtour verpflichtet, wenn unvorhersehbare besondere Umstände eintreten, bei denen die körperliche Sicherheit seiner Gäste gefährdet erscheint. Die Gäste können aus diesen Umständen somit keine Ersatzansprüche dem Berg- & Skiführer gegenüber geltend machen. Hierbei hat sich die Entscheidung nach dem schwächsten Gast zu richten, und die übrigen Gäste teilen dasselbe Schicksal der Unternehmung. Nur für Berg- & Skiführer – nicht für Alpinschulen: Es gilt der Grundsatz der persönlichen Ausführung des Führervertrages. Für den Fall einer Verhinderung durch wichtige Gründe (beispielsweise Krankheit, Todesfall in der Familie, o. Ä.) ist der Berg- & Skiführer zur Übertragung der Führungstätigkeit an einen Dritten berechtigt. Der Gast stimmt dieser Übertragungsmöglichkeit ausdrücklich zu. In einem solchen Fall ist die Haftung auf ein allfälliges Auswahlverschulden begrenzt.",
    ],
  },
  {
    id: "third-party-information",
    heading: "12. Auskunftserteilung an Dritte",
    body: [
      "Auskünfte über die Namen der Gäste sowie die Aufenthaltsorte werden an Dritte auch bei dringenden Fällen nicht erteilt, es sei denn, die Gäste haben ausdrücklich eine Auskunftserteilung gewünscht. Die durch die Übermittlung dringender Nachrichten entstehenden Kosten gehen zu Lasten des Reisenden.",
    ],
  },
  {
    id: "data-protection",
    heading: "13. Datenschutz und Werbung",
    body: [
      "Der Berg- & Skiführer ist berechtigt, personenbezogene Daten im Rahmen der Vertragsabwicklung und der sich aus dem Vertrag ergebenden Zwecke zu verarbeiten und zu speichern. Des Weiteren stimmt der Gast bei Buchung ausdrücklich zu, dass personenbezogene Daten an Kursleiter, Teilnehmer und Unterkunft weitergegeben werden. Mit der Teilnahme an einer Veranstaltung stimmt der Teilnehmer zu, dass Videos und Fotos, die von ihm während der Unternehmung gemacht worden sind, für Werbezwecke des Berg- & Skiführers verwendet werden dürfen.",
    ],
  },
  {
    id: "final-provisions",
    heading: "14. Schlussbestimmungen",
    body: [
      "Es gilt das österreichische Recht unter Ausschluss der Kollisionsnormen. Sollten einzelne Bestimmungen des Vertrags mit dem Gast, einschließlich dieser Allgemeinen Geschäftsbedingungen, ganz oder teilweise unwirksam sein oder werden, so wird hierdurch die Gültigkeit der übrigen Bestimmungen nicht berührt. Die ganz oder teilweise unwirksame Regelung wird durch eine Regelung ersetzt, die dem wirtschaftlichen Zweck der unwirksamen Regelung möglichst nahe kommt.",
    ],
  },
];

const termsByLocale: Record<Locale, TermsSection[]> = { en, de };

export function getTermsSections(locale: Locale): TermsSection[] {
  return termsByLocale[locale];
}
