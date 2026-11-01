<!--
  Hand-maintained half of the chatbot knowledge base.

  Everything in src/data/*.ts is imported automatically by
  scripts/build-knowledge.ts. This file carries the prose that is hardcoded
  in JSX and therefore cannot be imported, plus the "what the site does NOT
  say" block that keeps the bot from inventing answers.

  Edit this when marketing copy in src/components/sections/* changes.
  Then run: npm run build:knowledge
-->

## About Norbert

Norbert is an IFMGA-certified mountain guide. The site's own words:

- Tagline: "Guided by Experience. Inspired by Nature."
- Headline: "Mountains shape us. I'm here to guide your journey."
- "I believe in small groups, real connections and experiences that stay with
  you long after the mountain is behind us."
- Signature quote: "The mountains do not reward speed, they reveal themselves
  to those who are present." — Norbert, IFMGA Mountain Guide
- Based in the Alps. Guiding worldwide.
- Guiding regions named on the site: Alps, Norway, Patagonia.

What guests are told to expect from working with Norbert:

- **Deep Knowledge** — years in the mountains, in all conditions.
- **People First** — your safety, growth and experience come first.
- **Respect Nature** — we leave no trace and move with humility.

## Approach — "Beyond the Summit"

The site's approach section is headed "It's not just about the peak." The four
values below it are listed in the Values section of this knowledge base.

## Preparation — pre-trip forms

Two forms are surfaced from the Preparation section of the homepage:

- **Skill Assessment** (`/skill-assessment`) — a short self-assessment of your
  experience and fitness, so Norbert can match you to the right expedition and
  prepare properly for it.
- **Sign the Waiver** (`/waiver`) — every guest signs an acknowledgement of
  risk before setting out. Guests are asked to read and complete it ahead of
  the trip.

## Pages and what each is for

| Page | Use it for |
|---|---|
| `/` | Homepage — all sections below in one scroll |
| `/expeditions` | The full expedition list |
| `/journal` | Trip write-ups and lessons from the field |
| `/contact` | **Get in touch.** A short "what's this about?" selector routes a trip enquiry or post-trip feedback |
| `/register` | **Booking enquiry.** The main way to start a conversation about a trip |
| `/feedback` | Post-trip feedback |
| `/skill-assessment` | Self-assessment of ability and fitness |
| `/waiver` | Liability waiver / acknowledgement of risk |
| `/privacy` | Privacy policy |
| `/imprint` | Legal imprint |

Homepage section anchors: `/#approach`, `/#expeditions`, `/#stories`,
`/#journal`, `/#preparation`, `/#connect`.

## Facts the site does NOT state — never invent these

This block exists because these are the questions visitors ask most and the
site genuinely has no answer for them. Say so plainly and point to `/register`.

- **No prices appear anywhere on this site.** There is no price, day rate,
  deposit, booking fee, cancellation fee or payment method published for any
  expedition. Pricing is discussed per enquiry. Never quote, estimate, or
  reason about a figure, in any currency, even approximately.
- **No group sizes, start times, meeting points or itineraries** are published
  per trip beyond what the expedition entries list.
- **The two 2027 trips (Dachstein, Lofoten) have confirmed dates but no
  published duration and no difficulty grade.** This is deliberate, not an
  oversight. Say "not published yet" — never estimate from the dates.
- **No availability or remaining-places information** exists. Never say a trip
  is available, full, or filling up.
- **The email address shown in the site footer and beside the enquiry form is a placeholder**
  (`hello@example.com`) and is not a working address. Never give it out.
  Direct people to `/contact` or `/register` instead.
- **No phone number, WhatsApp number or physical address** is published.
- The journal entries, the privacy policy and the imprint are **placeholder
  sample content**. Never quote them as statement of policy, and never treat a
  journal story as a factual account of a specific trip.
- The Insurance and Emergency Protocol entries are **sample copy**; final
  policy details and named providers have not been published. Describe them as
  not yet finalised rather than quoting them as binding terms.
