# Indian Naval Maritime Museum (Fort Kochi) — Technical & Functional Site Audit

**Audited URL:** `https://www.indiannavalmaritimemuseum.com`  
**Audit Date:** 11 December 2026  
**Prepared For:** Website Remake & UX Modernization  

---

## 1. Executive Summary

The **Indian Naval Maritime Museum** website (`indiannavalmaritimemuseum.com`) serves as the public digital front door for the naval heritage museum located at Fort Kochi, Kerala (associated with INS Dronacharya).

- **Primary Purpose:** Inform prospective visitors about museum timings, location, and ticket pricing; showcase the museum's 64-item artifact collection (with historical write-ups and audio guides); promote naval events and media; and facilitate online ticket booking via ICICI Bank EasyPay as well as job applications.
- **Target Audience:** Domestic and international tourists visiting Fort Kochi, school/college groups, naval history enthusiasts, local families, and prospective museum staff/applicants.
- **Technical Architecture:** Custom-built **PHP 8.3.37** application hosted on **Hostinger** (`hpanel` / `hcdn`), using flat `.php` routes with per-page inline CSS/JS, Font Awesome `6.5.0`, and Google Fonts (`Cinzel` and `Manrope` on the homepage; system fonts on inner pages). Homepage CSS variables (`--page-bg`, `--text-color`, `--menu-bg`, `--menu-text`) indicate a PHP-backed theme customizer.
- **High-Level Assessment:** While the site contains genuinely valuable core content—especially the **64-artifact archive** and **MP3 audio guides**—it suffers from fragmented navigation across pages, conflicting ticket prices and opening hours, 404 asset errors, severe image-loading bottlenecks, placeholder/broken links, and incomplete mobile/accessibility implementation.

---

## 2. Complete Sitemap & Navigation Structure

### 2.1 Discovered Internal Routes (13 Routes)

| # | Route | Page Title | Hierarchy / Parent |
|---|-------|-----------|-------------------|
| 1 | `/` (`/index.php`) | `Indian Naval Maritime Museum | Fort Kochi` | Root / Homepage |
| 2 | `/about.php` | `About Us | Indian Naval Maritime Museum` | Primary Info |
| 3 | `/collections.php` | `Collections | Indian Naval Maritime Museum` | Archive Index |
| 4 | `/collection-details.php?id=<id>` | `<Artifact Title>` (e.g., `INS Vikrant– Scale Model` for `id=57`) | Child of `/collections.php` |
| 5 | `/gallery.php` | `Gallery | Indian Naval Maritime Museum` | Media |
| 6 | `/book-ticket.php` | `Book Tickets | Indian Naval Maritime Museum` | Ticketing Step 1 (Guidelines & Rates) |
| 7 | `/booking.php` | `Booking Form | Indian Naval Maritime Museum` | Ticketing Step 2 (Child of `/book-ticket.php`) |
| 8 | `/pay.php` | `Secure Payment | Indian Naval Maritime Museum` | Ticketing Step 3 (Child of `/booking.php`) |
| 9 | `/videos.php` | `Videos | Indian Naval Maritime Museum` | Media |
| 10 | `/careers.php` | `Careers | Indian Naval Maritime Museum` | Recruitment |
| 11 | `/downloads.php` | `Downloads | Indian Naval Maritime Museum` | Resources |
| 12 | `/contact.php` | `Contact Us | Indian Naval Maritime Museum` | Visitor Support |
| 13 | `/events.php` | `Major Events & Announcements | Indian Naval Maritime Museum` | News & Events |

### 2.2 Navigation Placement & Consistency Matrix

Navigation is **not shared via a unified component** across the site. Four different navigation patterns exist:

1. **Homepage Top Nav (6 links):** `Home`, `About Us`, `Gallery`, `Book Tickets`, `Videos`, `Contact`. *(Omits `Collections`, `Careers`, `Downloads`, `Events`.)*
2. **Homepage Hamburger / Slide-out Drawer (`.side-menu`, 10 links):** `Home`, `About Us`, `Collections`, `Gallery`, `Book Tickets`, `Videos`, `Careers`, `Downloads`, `Contact`, `Events`. *(Omits direct link to `booking.php`, which is reached via `book-ticket.php`.)*
3. **Minimal Back-Link Pages (`/about.php`, `/collections.php`, `/gallery.php`, `/book-ticket.php`, `/careers.php`):** Render only a `Back to Home` / `← Back` link. Note: `/about.php` displays a `☰` toggle that is non-functional.
4. **8-Link Drawer Pages (`/videos.php`, `/downloads.php`, `/contact.php`):** Drawer includes `Home`, `About Us`, `Collections`, `Gallery`, `Videos`, `Downloads`, `Careers`, `Contact`. *(Omits `Book Tickets` and `Events`.)*
5. **Events Top Nav (`/events.php`, 7 links):** `Home`, `About`, `Collections`, `Gallery`, `Events`, `Videos`, `Contact`. *(Omits `Book Tickets`, `Careers`, `Downloads`, and has no hamburger menu.)*

---

## 3. Page-by-Page Feature Breakdown

### 3.1 Homepage (`/` & `/index.php`)
- **Purpose:** Primary landing page introducing the museum, key visitor info, and entry points to ticketing, collections, media, and contact.
- **Layout Sections:**
  1. **Header & Navigation:** Brand title, 6-link top nav, `=` hamburger toggle opening `.side-menu`.
  2. **Hero Section:** Kicker (`FORT KOCHI HERITAGE DESTINATION`), H1 (`INDIAN NAVAL MARITIME MUSEUM`), intro copy, 3 badges (`Naval Heritage`, `Fort Kochi`, `Historic Collections`), and a side highlight card (`Preserving India's Naval Legacy`).
  3. **Book Your Tickets Banner:** CTA linking to `book-ticket.php` (button label is literally `"click"`).
  4. **Museum Experience:** Embedded YouTube video (`Ahoy… Hello… Namaste! || #IFR2026 Official Song`) + `More Videos` CTA (`videos.php`).
  5. **About the Museum:** Short overview + `Read More` CTA (`about.php`).
  6. **Collections:** 4 category cards (`Ships and Submarines`, `Weapons`, `Uniforms`, `Models`) — all 4 link to `collections.php` without category filter parameters.
  7. **What Our Visitors Say:** 3 static testimonials + `View All Reviews on Google` external link.
  8. **Gallery Highlights:** Photo preview strip + `View Full Gallery` CTA (`gallery.php`).
  9. **Major Events & Announcements:** Featured card (`Annual Naval Heritage Exhibition`) + `View Event` CTA (`events.php`).
  10. **Museum Timings:** Weekdays `9:30 AM – 5:30 PM`, Weekends `9:30 AM – 8:00 PM`, `"Open Daily."`
  11. **Location:** Address (`K.J. Herschel Road, Veli, Fort Kochi, Kerala`) + embedded Google Map.
  12. **Footer & Floating Widgets:** Social links (Instagram, Facebook, YouTube, WhatsApp, Phone), floating WhatsApp chat CTA, and a floating robot/chatbot icon (``).

### 3.2 About Us (`/about.php`)
- **Purpose:** Institutional background on the museum and INS Dronacharya.
- **Layout & Content:** Breadcrumb (`Home / About Us`), H1 (`About Us`), H2 (`About the Museum`), a single introductory paragraph, and a concluding line (`"Let's look at some key aspects of the Indian Naval Maritime Museum."`) followed by empty line breaks (truncated/unfinished content).
- **Interactive / Footer Elements:** Non-functional `☰` menu toggle; footer social icons and floating WhatsApp link all point to `about.php#`.

### 3.3 Collections (`/collections.php`)
- **Purpose:** Searchable catalog of the museum's 64 exhibits and artifacts.
- **Layout & Content:** Back link, live search `textbox`, live result counter (`64 artifacts`), and 64 artifact cards (`id=2` through `id=60`+, e.g., *World War II Bunkers*, *Sea King Helicopter*, *BANSHEE EAT*, *MR-104 Radar Antenna*, *AK-230 Naval Gun Mount*, *INS Vikrant Scale Model*).
- **Interactive Controls:** Client-side instant search filter (verified: typing `"Vikrant"` filters down to `"1 artifact"`).
- **Performance Note:** All 64 unoptimized PNG images load eagerly on initial page load without pagination or `loading="lazy"`, causing >10-second timeouts.

### 3.4 Collection Details (`/collection-details.php?id=<id>`)
- **Purpose:** Detailed exhibit page with high-res imagery, historical narrative, and audio narration.
- **Layout & Content (verified on `id=57`):**
  - `Back to Collections` link
  - Artifact image (`uploads/INS%20VIKRANTH.png`)
  - H1 title (`INS Vikrant– Scale Model`)
  - **Audio Guide Widget:** Plays `uploads/audio/Insvikranth.mp3` with `Play`, speed toggles (`0.75x`, `1x`, `1.5x`, `2x`), and `Stop` controls
  - 5 paragraphs of historical description

### 3.5 Gallery (`/gallery.php`)
- **Purpose:** Photo showcase of the museum.
- **Layout & Content:** `← Back to Home`, H1 (`Museum Gallery`), and 5 images served from `/images/` (including AI-generated asset filenames such as `Gemini_Generated_Image_...png` and `1780822199_ChatGPT Image...png`). No lightbox or category filter; images lack `alt` text in the accessibility tree.

### 3.6 Book Tickets (`/book-ticket.php`)
- **Purpose:** Pre-booking visitor rules, ticket tariff display, and policy disclosures.
- **Layout & Content:**
  - **Visitor Guidelines:** No pets, use waste baskets, no food inside the bunker area.
  - **Ticket Prices:** Adults `₹ 80`, Children (Below 12 Years) `₹ 40`, Foreign Nationals `₹ 200`.
  - **Primary CTA:** `Proceed to Booking` → `booking.php`.
  - **Policy Modals:** `Privacy Policy`, `Terms & Conditions`, `Return / Refund / Cancellation Policy` (verified: clicking `Privacy Policy` opens an inline modal with a non-button `×` close trigger).

### 3.7 Booking Form (`/booking.php`)
- **Purpose:** Collect visitor details and ticket quantities and compute total payable amount.
- **Interactive Controls:** Live JS `calculateTotal()` updates `Total Amount: ₹ <total>` as quantities change.
- **Pricing Conflict:** Form labels and calculations use **Adults `₹50`** and **Children `₹25`** (Foreign `₹200`), contradicting `/book-ticket.php` (`₹80` / `₹40`).
- **UI Defect:** Displays both `<button type="submit">Proceed to Payment</button>` and a redundant, unstyled `<a href="pay.php" class="btn">Proceed to Booking</a>` (missing space before `class`).

### 3.8 Payment (`/pay.php`)
- **Purpose:** Order review and handoff to ICICI Bank EasyPay gateway.
- **Layout & Content:** Displays `Name`, `Email`, `Phone`, `Tickets` (defaults to `1` on direct GET), `Total Amount` (defaults to `₹100` on direct GET), and a `<form>` with `Proceed to ICICI EasyPay` (`100% Secure Payment Powered by ICICI Bank EasyPay`).

### 3.9 Videos (`/videos.php`)
- **Purpose:** Curated naval video showcase.
- **Layout & Content:** 2 embedded YouTube videos (`Indian Navy Song 2022: 'Hum Taiyyar hain'` and `Ahoy… Hello… Namaste! || #IFR2026 Official Song`) with captions `"navy"` and `"navy song"`.

### 3.10 Careers (`/careers.php`)
- **Purpose:** Online job application portal for museum roles.
- **Layout & Content:** Role application form (`method="post"`, `enctype="multipart/form-data"`) with `Submit Application` button.

### 3.11 Downloads (`/downloads.php`)
- **Purpose:** Repository for official brochures, circulars, or forms.
- **Layout & Content:** Currently displays `"No downloads available."` Page requests `/hero2.png` (404), and floating WhatsApp link points to `downloads.php#`.

### 3.12 Contact Us (`/contact.php`)
- **Purpose:** Direct museum contact details and map directions.
- **Layout & Content:** Address (`K.J. Herschel Road, Veliground Fort Kochi, Kerala, India`), Phone (`+91 9074102135`), Email (`indiannavymuseum@gmail.com`), embedded Google Map, and working WhatsApp link. Requests `/hero2.png` (404). No web contact form or school/group inquiry form exists.

### 3.13 Major Events & Announcements (`/events.php`)
- **Purpose:** Event calendar and public notices.
- **Layout & Content:**
  - **Events:** `12 August 2026` — `Indian Naval Band Concert` (with poster image); `30 November -0001` — `monday is off` (malformed PHP zero-date output).
  - **Announcements:** `"No announcements available."`
  - **Asset Error:** Requests `/hero-events.png` (404).

---

## 4. User Workflows & Journeys

### 4.1 Checking Museum Timings & Ticket Fees
1. **Timings:** User lands on `/` → scrolls to **Museum Timings** (`Weekdays: 9:30 AM – 5:30 PM`, `Weekends: 9:30 AM – 8:00 PM`, `"Open Daily."`).  
   - *Friction:* `/events.php` lists `"monday is off"`, directly contradicting `"Open Daily."` on `/`.
2. **Fees:** User clicks `Book Tickets` (top nav) or `"click"` CTA on `/` → lands on `/book-ticket.php` → sees `₹ 80` (Adults), `₹ 40` (Children < 12), `₹ 200` (Foreign Nationals).  
   - *Friction:* Proceeding to `/booking.php` shows `₹50` / `₹25` / `₹200` instead.

### 4.2 Booking Tickets Online
1. `/` → click `Book Tickets` → `/book-ticket.php` (read guidelines, optional policy modals).
2. Click `Proceed to Booking` → `/booking.php`.
3. Fill `Full Name`, `Email`, `Phone`, and ticket counts (`Adults`, `Children`, `Foreign`).
4. Click `Proceed to Payment` → `POST` to `/pay.php` → review summary and click `Proceed to ICICI EasyPay`.
   - *Friction:* No visit date or time-slot selection exists; duplicate `"Proceed to Booking"` link bypasses form submission (`pay.php` defaults to `1` ticket / `₹100` on direct GET).

### 4.3 Locating the Museum
1. User scrolls to **Location** on `/` or navigates to `/contact.php`.
2. Views street address (`K.J. Herschel Road, Veli, Fort Kochi, Kerala`) and interacts with the embedded Google Map iframe.

### 4.4 Exploring Exhibits & Reading Naval History
1. User clicks a category card on `/` (e.g., `Ships and Submarines`) or opens the hamburger menu → `Collections` → `/collections.php`.
   - *Friction:* Category cards on `/` do not filter `/collections.php`; all 64 items load at once.
2. User types a keyword in the search box (e.g., `"Vikrant"`) to filter cards.
3. User clicks an artifact card → `/collection-details.php?id=<id>` → reads multi-paragraph history and plays the MP3 **Audio Guide** (with `0.75x`–`2x` speed controls).

### 4.5 Contacting Staff / Planning a Group or School Visit
1. User navigates to `/contact.php` (or uses footer/floating CTAs on `/`).
2. Initiates contact via Phone (`+91 9074102135`), Email (`indiannavymuseum@gmail.com`), or WhatsApp (`wa.me/919074102135`).
   - *Gap:* There is no web contact form and no dedicated group/school visit booking or inquiry workflow.

### 4.6 Applying for a Job
1. User opens `/` hamburger drawer → `Careers` → `/careers.php`.
2. Selects position, uploads resume, and submits form.

---

## 5. Forms, Downloads & External Integrations

### 5.1 Forms Inventory

| Form | Route | Method / Action | Fields & Validation | Issues |
|------|-------|----------------|---------------------|--------|
| **Ticket Booking** | `/booking.php` | `POST` → `pay.php` | `name` (`text`, required), `email` (`email`, required), `phone` (`text`, required), `adult` (`number`, `min=0`, default `0`), `child` (`number`, `min=0`, default `0`), `foreign` (`number`, `min=0`, default `0`) | Price mismatch (`₹50`/`₹25` vs `₹80`/`₹40`); `phone` lacks `tel` type/pattern; no visit date/time; duplicate `<a>` CTA to `pay.php` |
| **Payment Handoff** | `/pay.php` | `<form>` → ICICI EasyPay | Displays `Name`, `Email`, `Phone`, `Tickets`, `Total Amount` + `Proceed to ICICI EasyPay` submit button | Direct GET falls back to `1` ticket / `₹100` |
| **Job Application** | `/careers.php` | `POST`, `multipart/form-data` | `name` (`text`, required), `email` (`email`, required), `phone` (`text`, required), `position` (`<select>`, required: `Museum Guide`, `Administrative Staff`, `Security Personnel`, `Archivist`, `Technical Support`), `resume` (`file`, required), `message` (`textarea`, optional) | `resume` lacks `accept` attribute (e.g., `.pdf,.doc,.docx`); `phone` lacks `tel`/pattern |

### 5.2 Downloadable Assets
- `/downloads.php` currently contains **zero downloadable files** (`"No downloads available."`).
- Artifact audio files are served directly as MP3s (e.g., `/uploads/audio/Insvikranth.mp3`).

### 5.3 Third-Party Embeds & External Links

| Integration | Location(s) | Exact Destination / Embed URL | Notes |
|-------------|-------------|-------------------------------|-------|
| **Google Maps Embed** | `/`, `/contact.php` | `https://www.google.com/maps?q=Indian+Naval+Maritime+Museum+Kochi&output=embed` | Functional |
| **Google Reviews** | `/` | `https://maps.app.goo.gl/jWPgzPzfjKfUnfNZ7` | External `View All Reviews on Google` link |
| **YouTube Embed 1** | `/`, `/videos.php` | `https://www.youtube.com/embed/X1fvyDnx4QQ?si=aq7gW2GqsdDr4gqw` | `#IFR2026 Official Song` |
| **YouTube Embed 2** | `/videos.php` | `https://www.youtube.com/embed/Uf9zDKR7MW4?si=nDXbbhd02qgwEH6t?rel=0` | Malformed query string (two `?` characters) |
| **WhatsApp** | `/`, `/contact.php` | `https://wa.me/919074102135` | Prefilled inquiry text on `/` floating CTA; broken `#` on `about.php` & `downloads.php` |
| **Phone / Email** | `/`, `/contact.php` | `tel:+919074102135`, `mailto:indiannavymuseum@gmail.com` | Functional |
| **Instagram** | `/` footer | `https://www.instagram.com/accounts/login/?hl=en` | Points to generic Instagram login, not a museum profile |
| **Facebook** | `/` footer | `https://www.facebook.com/` | Points to generic Facebook root, not a museum page |
| **YouTube Channel** | `/` footer | `https://youtube.com/@chanthutss?si=irV7vFhV6mpqIHRe` | Points to a personal YouTube handle (`@chanthutss`) |

---

## 6. UX Issues & Broken Elements

### 6.1 Critical Functional & Data Bugs
1. **Ticket Price Contradiction:** `/book-ticket.php` advertises **₹80 (Adults)** and **₹40 (Children)**, while `/booking.php` calculates **₹50** and **₹25**.
2. **Operating Hours Contradiction:** `/` states `"Open Daily."`, while `/events.php` displays an event/notice reading `"monday is off"`.
3. **404 Missing Hero Images:**
   - `GET /hero2.png` returns **404** on `/downloads.php` and `/contact.php`.
   - `GET /hero-events.png` returns **404** on `/events.php`.
4. **Broken Date Rendering:** `/events.php` renders `30 November -0001` (classic PHP `date()` output on an empty/zero date).
5. **Broken Booking Flow Shortcut:** `/booking.php` includes a raw `<a href="pay.php" class="btn">Proceed to Booking</a>` next to the submit button, allowing users to jump to `/pay.php` with default `1` ticket / `₹100`.

### 6.2 Navigation, Links & Content Defects
6. **Inconsistent Navigation:** 4 separate nav structures across 13 pages; `Collections`, `Events`, `Downloads`, and `Careers` are missing from the homepage top bar.
7. **Non-Functional Menu & Dead Footer Links:** On `/about.php`, the `☰` toggle does nothing and all social/WhatsApp links point to `about.php#`. On `/downloads.php`, the WhatsApp link points to `downloads.php#`.
8. **Truncated Copy:** `/about.php` ends mid-transition (`"Let's look at some key aspects..."`) followed by blank line breaks.
9. **Literal `"click"` CTA:** Homepage's primary **Book Your Tickets** button text is `"click"`.
10. **Placeholder Social Links:** Homepage Instagram and Facebook links go to generic login/home pages, and YouTube links to a personal channel.

### 6.3 Performance, Accessibility & SEO Gaps
11. **Severe Performance Bottleneck (`/collections.php`):** Eagerly loads 64 full-size PNGs simultaneously, causing >10s load timeouts.
12. **Accessibility Violations:**
    - Interactive controls (`=` / `☰` menu toggles, `` chatbot icon, `×` modal close) use non-semantic elements without `<button>` or `aria-label`.
    - `/gallery.php` images lack `alt` text.
13. **SEO / Meta Tag Bugs (`/`):** `<link rel="canonical">` and `og:url` point to a different domain (`https://www.indiannavalmuseumkochi.in/`), and `og:image` / `twitter:image` use a relative `"hero.png"` path.
14. **Unprofessional Gallery Filenames:** `/gallery.php` serves raw AI-generated filenames (`Gemini_Generated_Image_...png`, `1780822199_ChatGPT Image...png`).

---

## 7. Remake Blueprint (Replicate vs. Redesign)

### 7.1 Essential Features to Replicate (1:1 Functional Parity)
- **Complete 64-Artifact Archive & Detail Pages:** Preserve all 64 exhibits, historical write-ups, and high-res photography.
- **Exhibit Audio Guide Player:** Preserve the per-artifact MP3 audio guide with `Play`/`Stop` and playback speed controls (`0.75x`, `1x`, `1.5x`, `2x`).
- **Ticketing & ICICI EasyPay Integration:** Preserve the 3-tier pricing structure (Adults, Children < 12, Foreign Nationals), visitor guidelines, policy disclosures, and ICICI Bank EasyPay checkout handoff (after confirming official tariff with museum staff).
- **Careers Application Portal:** Preserve role-based applications with resume upload.
- **Core Visitor Info:** Preserve Fort Kochi address, Google Maps location, timings, phone (`+91 9074102135`), email (`indiannavymuseum@gmail.com`), and WhatsApp quick-chat.

### 7.2 Workflows & UI Components to Modernize / Redesign
1. **Unified Navigation & Design System:**
   - Replace per-page inline CSS/navs with a single responsive header/footer component, accessible `<button aria-label="...">` mobile drawer, and consistent naval heritage typography/palette (retaining `Cinzel` + `Manrope` while fixing low-contrast theme variables).
2. **Collections & Gallery Performance + Filtering:**
   - Convert PNGs to WebP/AVIF, add `loading="lazy"`, pagination or virtualized grid, and **wire the 4 homepage category cards** (`Ships and Submarines`, `Weapons`, `Uniforms`, `Models`) to deep-link into `/collections?category=...`.
   - Add an accessible **Lightbox** and descriptive `alt` text to `/gallery`.
3. **Streamlined Ticket Booking UX:**
   - Reconcile tariff discrepancy (`₹80/₹40` vs `₹50/₹25`) from a single source of truth.
   - Combine guidelines + booking into a clean, validated multi-step or single-page flow with a **visit date picker**, **time-slot selector**, `tel` input validation, and remove the broken `pay.php` shortcut link.
4. **Dedicated Group / School Visit & Contact Forms:**
   - Add an online Contact & Group/School Visit Inquiry form on `/contact` (institution name, student count, preferred date, contact details) alongside Phone/WhatsApp.
5. **Single Source of Truth for Timings & Events:**
   - Resolve the `"Open Daily"` vs `"monday is off"` conflict in a shared schedule config, validate event dates before formatting, and hide empty announcements/downloads gracefully instead of showing `"No downloads available."`
6. **SEO, Accessibility & Asset Cleanup:**
   - Fix `canonical`, `og:url`, and `og:image` to use `https://www.indiannavalmaritimemuseum.com/...`, replace broken `hero2.png`/`hero-events.png` references, audit all `aria-label`/`alt` attributes, and verify official social media handles.
