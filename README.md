<!--
  Profile README for github.com/charan0027

  - Edit anything outside the auto-updated blocks.
  - Auto-updated blocks sit between START/END comment markers named ACTIVITY, BLOG-POST-LIST, STATS and UPDATED.
    .github/workflows/update-readme.yml rewrites them every 6 hours; anything typed inside them is replaced.
    Settings for the feed and the stats card are at the top of .github/scripts/update-profile.mjs.
  - Every image in /assets has a dark and a light version, picked with <picture> and prefers-color-scheme.
    The hero and project covers are drawn by .github/design/build-assets.mjs (macOS; edit, run, commit).
-->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/hero-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/hero-light.svg">
  <img alt="Charan Vijayan, urban designer turned technopreneur: local-first software for the physical world. A transit-map line traces the journey from CEPT (urban design, 2018) to IIHS (urban informatics, 2023), NTU (technopreneurship, 2026), Ecoxidiser (deep tech, 2026) and now, shipping local-first tools." src="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/hero-light.svg" width="100%">
</picture>

**I build software that works where the cloud can't — or shouldn't:** on construction sites, in private meetings, inside your own files.<br>
Trained in urban design, sharpened on city data at IIHS, now co-founding a deep-tech venture at NTU.

<samp>[NOW](#now) · [WORK](#selected-work) · [EXPERIENCE](#experience) · [WRITING](#writing--research) · [STACK](#stack--stats) · [CONNECT](#connect)</samp>

## Now

<sub><samp>DECEMBER 2026</samp></sub>
<!-- Edit these lines once a month. -->

- **Co-founding Ecoxidiser** — on-site, on-demand ultra-high-purity hydrogen peroxide for semiconductor fabs, replacing an imported supply chain of hazardous bulk chemicals. Backed by the NTU GET Innovation Grant.
- **Building PlanTrue** — 5 of 12 milestones shipped. Next: the review console, where site photos become verified progress.
- **Building Hushnote** — benchmarking on-device transcription (error rate, turnaround, memory) ahead of a first beta.
- **Investing** — running diligence on four early-stage startups at Protégé Ventures, Southeast Asia's first student-run VC fund.

<!-- ACTIVITY:START -->
<sub><samp>LATEST PUBLIC ACTIVITY</samp></sub><br>
<sub>Quiet on public repos right now: PlanTrue and Hushnote are being built in private. New public commits, PRs and releases show up here automatically.</sub>
<!-- ACTIVITY:END -->

## Selected work

<table>
<tr>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/plantrue-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/plantrue-light.svg">
  <img alt="PlanTrue: an isometric structural frame with today's columns highlighted, the next floor dashed, and an evening debrief answering 'Go to site tomorrow? No.'" src="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/plantrue-light.svg" width="100%">
</picture>

### PlanTrue
<sub><samp>CONSTRUCTION TECH · PRIVATE MVP · 5/12 MILESTONES</samp></sub>

**Go to site only when the site needs you.** PlanTrue turns 2D structural CAD into a 3D model of every footing, column, beam and slab, tracks what gets built each day, and tells architects each evening: *go to site tomorrow — yes or no*.

- Reads DXF drawings and finds grids, columns, beams and openings: 100% on clean test drawings (sizes within 5 mm), with doubtful elements flagged on messy ones
- 3D viewer coloured by build status, with a time slider and IFC export
- Offline-first site capture app (photos, 360°, video, face blur) plus an edge agent for fixed site cameras

<sub>Next.js · React Three Fiber · FastAPI · PostgreSQL · ezdxf · IfcOpenShell · Docker</sub>

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/private-pdf-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/private-pdf-light.svg">
  <img alt="Private PDF: a stack of pages with redacted lines beside a crossed-out Wi-Fi symbol and the words '0 requests'." src="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/private-pdf-light.svg" width="100%">
</picture>

### Private PDF
<sub><samp>PRIVACY TOOL · v1.0 · MIT</samp></sub>

**25 PDF tools in one offline HTML file.** Merge, split, sign, OCR, compress, encrypt and truly redact, without a single byte leaving your device.

- No-network guarantee in three independent layers, from a locked-down CSP (`connect-⁠src 'none'`, Trusted Types) to rewriting every network call in the bundled libraries so it throws
- True redaction: pages are rebuilt from pixels, and the download stays blocked until the re-opened file verifies
- 35 end-to-end tests pass in Chromium, Firefox and WebKit

<sub>JavaScript · WebAssembly (qpdf, Tesseract) · pdf.js · pdf-lib · esbuild · Playwright</sub>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/hushnote-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/hushnote-light.svg">
  <img alt="Hushnote: two audio tracks, 'me' and 'others', flowing into on-device notes with checked action items." src="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/hushnote-light.svg" width="100%">
</picture>

### Hushnote
<sub><samp>MACOS APP · IN DEVELOPMENT</samp></sub>

**Meeting notes that never leave your Mac.** A bot-free notetaker and dictation app for Apple Silicon, designed so audio and transcripts stay on-device: no cloud, no meeting bot.

- Built: two-track capture (your mic plus the call's audio through Core Audio process taps), resampled to 16 kHz
- Built: `hn-⁠bench`, a harness that tracks word error rate, turnaround and peak memory
- Goal: transcript within 3 minutes and summary within 60 seconds of a one-hour call ending

<sub>Swift 6 · SwiftUI · Core Audio · GRDB / SQLite</sub>

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/chennai-urban-data-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/chennai-urban-data-light.svg">
  <img alt="Chennai urban analytics: an illustrative hexagon map of a coastal metro region, densest at the centre by the sea, with commute flows from the periphery." src="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/work/chennai-urban-data-light.svg" width="100%">
</picture>

### Mapping Chennai's jobs and commutes
<sub><samp>URBAN ANALYTICS · IIHS × CMDA · WORLD BANK-SUPPORTED</samp></sub>

**Data for a 5,904 km² master plan.** For Chennai's Third Master Plan, I led the analytics and visualisation on where jobs, incomes and commutes sit across the metropolitan region.

- Segmented commute and household-to-workplace demand by income group
- Built interactive R Markdown reports on household and workplace survey data, with anomaly detection in R
- **[Read the case study →](https://charan0027.github.io/Project-Alpha/CMDA/index.html)**

<sub>R · R Markdown · spatial analysis · survey analytics</sub>

</td>
</tr>
</table>

**Also built:** **Pocket Ledger**, an encrypted, offline personal-finance dashboard in a single HTML file. It imports bank statements and Singapore SimplyGo transit statements, then maps every bus and MRT journey. <sub>`AES-⁠256-⁠GCM` · `WebCrypto` · `SheetJS`</sub>

## Experience

<table>
<tr><th width="12%" align="left">When</th><th width="29%" align="left">Where</th><th align="left">What I did</th></tr>
<tr valign="top"><td><samp>2026–NOW</samp></td><td><b>Ecoxidiser</b><br><sub>Co-founder &amp; CBO · Singapore</sub></td><td>Commercialising on-site ultra-pure H₂O₂ generation for chip fabs. I run customer discovery, business development, finance, marketing and ops.</td></tr>
<tr valign="top"><td><samp>2026–NOW</samp></td><td><b>Protégé Ventures</b><br><sub>Investment Analyst · part-time</sub></td><td>Source, screen and diligence early-stage deals for Southeast Asia's first student-run VC fund. Four startups in diligence now.</td></tr>
<tr valign="top"><td><samp>2025–26</samp></td><td><b>Freelance</b><br><sub>Growth consultant · Tamil Nadu</sub></td><td>Built acquisition funnels (SEO, social, lead capture) for a quarry, a gym and a mango farm. The farm landed its first online customers within 30 days.</td></tr>
<tr valign="top"><td><samp>2023–25</samp></td><td><b>IIHS</b><br><sub>Urban Informatics Lab · Bengaluru</sub></td><td>Led analytics for Chennai's Third Master Plan. Helped model metro feeder-bus economics with BMRCL and MTC. Designed and ran 15 executive programmes for Indian government agencies on fleet electrification, negotiation and climate-resilient infrastructure.</td></tr>
<tr valign="top"><td><samp>2018–23</samp></td><td><b>CEPT University</b><br><sub>Bachelor of Urban Design</sub></td><td>Five and a half years of urban design studios; ran admin and elections for the student council. Now: MSc Technopreneurship &amp; Innovation at <b>NTU</b> (2027).</td></tr>
</table>

## Writing & research

<!-- BLOG-POST-LIST:START -->
<!-- BLOG-POST-LIST:END -->

- **Electric vehicle adoption patterns and energy infrastructure in Hyderabad** — lead author, presented at Energise 2025 (publication pending)
- **Does bad air keep people off the metro?** Bengaluru ridership against air quality for the OpenCity DataJam: ridership falls on high-AQI days, with clear thresholds and a one-to-two-day lag. **[Case&nbsp;study&nbsp;→](https://charan0027.github.io/Project-Alpha/Datajam/index.html)**
- **Water security in Chennai** — mapping access gaps and intervention points at the OpenCity Design Jam. **[Case&nbsp;study&nbsp;→](https://charan0027.github.io/Project-Alpha/DesignJam/index.html)**

## Stack & stats

<table>
<tr><td><samp>BUILD</samp></td><td>TypeScript · Python · Swift · SQL · R</td></tr>
<tr><td><samp>PRODUCT</samp></td><td>Next.js · React · React Three Fiber · FastAPI · PostgreSQL · SwiftUI · WebAssembly</td></tr>
<tr><td><samp>DATA&nbsp;&amp;&nbsp;SPATIAL</samp></td><td>Pandas · NumPy · R Markdown · QGIS · ArcGIS · Shapely · ezdxf · IfcOpenShell</td></tr>
<tr><td><samp>SHIP</samp></td><td>Docker · Playwright · Vitest · pytest · esbuild</td></tr>
<tr><td><samp>DESIGN</samp></td><td>AutoCAD · Rhino · SketchUp · Adobe Creative Suite</td></tr>
<tr><td><samp>HOW&nbsp;I&nbsp;BUILD</samp></td><td>Spec first, AI-native (Claude Code), test-gated. Every project keeps a <code>SPEC</code>, a <code>DECISIONS</code> log and a <code>PROGRESS</code> checklist, and ships only when its acceptance tests pass.</td></tr>
</table>

<!-- STATS:START -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/stats-dark.svg?v=d3ce6ee6">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/stats-light.svg?v=d3ce6ee6">
  <img alt="GitHub activity: 16 contributions in the last 12 months, on 3 days. Busiest week: 14 Dec 2025, with 15. 4 public repositories." src="https://raw.githubusercontent.com/charan0027/charan0027/main/assets/stats-light.svg?v=d3ce6ee6" width="100%">
</picture>
<!-- STATS:END -->

## Connect

Open to conversations about **deep-tech and climate ventures**, **construction tech**, **urban data**, and anything **local-first**.

**[LinkedIn](https://www.linkedin.com/in/charan-vijayan)** · **[Email](mailto:charanvijayan27@outlook.com)** · **[Portfolio](https://charan0027.github.io/Project-Alpha/)** · **[Studio work at CEPT](https://portfolio.cept.ac.in/student/charan-v-ug180124)**

<sub>Off the keyboard: rowing with the NTU Rowing Club, running ops for the NTU Product Management Club. I speak English, Tamil, Telugu and Hindi.</sub>

<!-- UPDATED:START -->
<sub><samp>STATS AND ACTIVITY REFRESH EVERY 6 HOURS · LAST CHANGE 14 DEC 2026</samp></sub>
<!-- UPDATED:END -->
