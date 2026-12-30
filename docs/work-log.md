# Work Log

Reconstructed from the full commit history (`git log`, all commits from 2026-08-11 to 2026-12-30) —
**not a real timer**. Methodology: commits on the same date within 60 minutes of each other are
grouped into one working session; each session gets a 20-minute buffer before its first commit
and 10 minutes after its last (time spent before the first save and wrapping up after the last);
a lone commit gets a 30-minute floor. Gaps over 60 minutes start a new session.

**This systematically undercounts any session that produced one large commit** — a squashed
scaffold, a big feature landed in a single commit, or heavy in-editor work between saves leaves
no timestamp trail for the clustering to see. Days flagged ⚠️ below contain at least one commit
that almost certainly represents more real work than its cluster's estimate shows. Treat every
number here as a floor, not a precise record — useful for a rough sense of where the time went,
not for billing to the hour.

## 2026-12-30 (~30m) ⚠️

- **~20:07** — Faster pages and better search tags, released and checked live. One commit that
  holds a PageSpeed review, a search-tag update and a database speed-up, so the real time is
  well above the 30-minute floor.
  - **PageSpeed (mobile report, 89):** the main cause was a slow first response from the server
    (1.1 – 4.6 s). The rest were accessibility items and oversized pictures.
  - **Database speed-up:** every reader ran "does this table and column exist" checks before each
    read, over a hundred database round trips per home page view. They now run once per server
    (`once()` in `lib/db.js`, 43 files); the two nav-menu seeders were left as they were. Page
    content is not cached, so Admin edits still show at once. Locally the home page went from
    about 0.15 s to 0.08 s; live, the first response went from 1.1 – 4.6 s to about 0.6 – 0.7 s.
  - **Pictures:** gallery, blog, About and doctor pictures are now resized (new `SmartImage`,
    Railway and JafzBiz hosts allowed in `next.config.mjs`, 30-day cache). The gallery loads
    early when it is near the screen. Only the hero picture is preloaded, so it no longer
    competes with the others for the first paint. All 32 home page pictures checked live.
  - **Accessibility:** the gallery strip buttons have names; the green "Today" badge is darker.
  - **Search tags:** the clinic is described as a medical clinic and diagnostic lab with logo,
    founding year, service area, hotline, Facebook link and both branches; a site search action
    for `/doctors`; breadcrumbs on doctor pages; site name and language in Open Graph; large
    snippets allowed; the sitemap no longer says every page changed "just now". An optional
    `GOOGLE_SITE_VERIFICATION` setting is read if set.
  - 51 tests and the build passed.
  - Still for the user: untick "Ask search engines not to list the doctor pages" in the JafzBiz
    settings (all doctor pages are currently hidden from Google), reword the home description
    that says "book appointments instantly", and run PageSpeed again.

## 2026-12-08 (~30m)

- **~02:45** — Bangla booking pages: session names, times, branch names and date digits are now
  in Bangla (`minuteText`, `sessionLabel`, `branchLabel` in `lib/visitingDays.js`). One new
  test; 51 tests passed. Released and checked live.

## 2026-12-07 (~6h 21m) ⚠️

- **20:16 – 21:31** — Home page improvements and a footer credit, released and checked live.
  - **Specialists section:** the words, departments and a "See all doctors" button are on the
    left. Four doctors are on the right, picked at random on each visit, from different departments
    where possible. On phones the doctors come between the words and the departments. All four
    fit on a 900px-tall desktop screen.
  - **Sharper home photos** (doctor photos unchanged):
    - Fresh frames from the original 1080p film, saved at full size (1688×950) and high quality,
      with light sharpening. The old files were heavily compressed (the CT photo was 38 KB).
    - Served at quality 90 instead of 75.
    - Size hints fixed: since the pages were widened, browsers had been downloading pictures 10–20%
      too small. Checked at phone, laptop, desktop and very wide sizes.
    - The three patient faces are already as large as the film allows.
  - All 50 tests and the build passed for those two changes.
  - **Footer:** "Powered by Bengal Intellect" shares a centred line with the copyright, separated
    by a bar; on phones the two stack. The name opens a WhatsApp chat with +8801717541499. Space
    was added below so the floating buttons don't cover the line on phones. All 50 tests passed;
    the link is on the live site, not yet tapped on a real phone.
  - **Blog picture:** drew `docs/blog/health-investment.jpg` (a clay savings pot) for the Bangla
    health post, which has none. Still to upload in Admin → Blog.
  - Dr. Md. Amirul Islam has a cartoon picture in JafzBiz and can now appear among the random
    four. Upload a real photo, or remove the cartoon so the home page skips that doctor.

- **15:45 – 19:11** — New home page on branch `home-redesign`, built from
  `mockup/home-redesign.html` with the clinic's own photos and a short film cut from its video.
  - **Hero:** a "clinic" top section with doctor search, live numbers and quick links. Admin →
    Hero can switch back to the slides.
  - **New sections:** services, "why us" and "our people", each switchable in Feature Config.
  - **Doctors, packages, branches, vision, header and footer:** redesigned; a navy top bar shows
    the hotline.
  - **Find a Doctor:** portrait cards on computers, more doctors load on scroll.
  - **"Find us" map:** shows the clinic's exact Google listing. A Maps share link pasted in
    Admin → Branches is followed to the full place address when saved.
  - **Logo:** drawn as a vector with real text, so "Since 2002" and the tagline are sharp. It
    shows at full width on the smaller pages that used to squeeze it into a square.
  - **Checks:** desktop, phone, dark mode and Bangla. Lighthouse on phone went from 72 (live)
    to 81; desktop 100.
  - **Admin catch-up:** checked every public section against Admin and added what was missing.
    - The clinic hero is now editable, with new Diagnostics, Why Us and Patients & Team screens.
      A patient photo can be hidden without a developer.
    - Branch photos, and Bangla for the stats and footer tagline.
    - Fixed the Vision picture upload, which the redesign had stopped showing.
    - Slide controls show only for the slides design, and `/compare-plans` is closed.
    - The build passed and all 50 tests; the new screens were tried on the local site.

  **Released to live** the same day, then checked on a computer and a phone; one fix followed,
  for the four numbers under the hero search not lining up on phones.

  **Later the same day, after checking on a phone** (each released separately):
  - **Hero film on phones:** it showed only a still photo there, by design. Phones now play a
    smaller copy (about 0.8 MB).
  - **Film saved on the device:** a return visit plays it without downloading. A first try with
    cache headers alone did not work on the live site and was replaced. Checked live.
  - **Doctor data:** the server now reuses JafzBiz's answer for 1 minute instead of 5. Pages
    are never stored on the visitor's device.
  - **Picture first:** film and photos on the left, and above the headline on a phone.
  - **No doctor counts:** every counted number of doctors is removed from the public site; the
    typed "100+ Doctors" stat is the only figure. Checked live.
  - **Wider pages:** the side margins are halved (about 336px to 176px on a 1900px screen), with
    header, sections and footer lined up. Checked live on the home page only.
  - **Hero cards:** removed "Doctors visiting today"; "A real person answers" is now "We're here
    to help". Hotline hours are not stated on the site, so no "all day" or "24/7" claim. Checked live.
  - **No placeholder content:** emptying News & Events brought two placeholders back. No admin
    list is pre-filled now, and an empty one hides its section and links. Tried against an empty
    database.
  - **Find a Doctor:** the nav bar stays fixed (the search row now scrolls), five doctors per row
    on wide screens, and the filter pills wrap on phones. Checked live.
  - **Shared links:** the preview picture is now the clinic logo instead of a lettered tile.
  - **New domain:** `www.southapollo.com` serves the site. JafzBiz was not allowing it for
    booking; it does now (permission checked, no booking sent). `NEXTAUTH_URL` now names it, so shared
    links, the sitemap and Google use the new address.
  - All 50 tests and the build passed. Not yet tried on a real iPhone or Android phone.

  **Still to do in the live Admin:**
  - Delete the two News & Events placeholders (`NEWS_1_TITLE`, `EVENT_1_TITLE`).
  - Paste the Maps link into the Sadar Road branch.
  - Type the Bangla stat labels and tagline in Admin.
  - The Vision card shows the meeting photo uploaded there, in place of the river view; remove
    that picture if the river view should stay.
  - Confirm patients in the photos agreed to appear on the website.

  Most of the redesign was built before its one large commit, so the time here understates it.

- **14:35 – 14:44** — Instant booking: where JafzBiz allows it, a visitor books and gets a serial
  at once; otherwise the same form sends a request. The button says which it will be, with an
  Instant booking filter in Find a Doctor, "Call us" for sessions closed online, "On hold" on the
  status page and JafzBiz's "are you a person" check when asked for. Merged with the newer work on
  `main` and released to live. The build passed and all 35 tests; booking was tried in a browser
  against a local stand-in only, because the JafzBiz test system refused the saved key. **After the
  release** all 45 doctors on the live site were still request only, and no real instant booking had
  been tried. The feature was built before these commits, so they badly understate its time.
- **~13:23** — Search results and the body finder now keep the clinic's doctor order: a doctor
  with no Display order number comes after the numbered ones, not before. **Not visible in the
  commit:** checked the live site and JafzBiz end to end; added Bangla specialty names, fixed two
  doctors' Friday hours and set the doctor order (1–42, from the 29 November database backup) in
  live JafzBiz, which the website follows. Typing order numbers on the Doctor Profile list was
  built and released in JafzBiz the same day (a separate project, not counted here).

## 2026-12-03 (~30m) ⚠️

- **~21:12** — Security fixes after a penetration test: sign-in pauses after repeated wrong
  passwords, limits on enquiries and visit records, checkout prices taken from the product list
  instead of the browser, private keys on order and booking confirmation links, a safer member
  sign-in redirect and stronger response headers.

## 2026-11-30 (~1h 32m) ⚠️

- **10:40 – 12:12** — Doctors now come only from the JafzBiz Website API: public doctor list with
  body finder, doctor and specialty pages, booking request and request status pages, a phone
  doctor finder, and the admin screen for the connection (the old doctor admin pages were
  removed). Fixed an admin sign-in gap so that every admin action and address checks sign-in, with
  a test for it. Made one Find a Doctor layout for phones and computers. Released to live. The
  work behind these commits took far longer than their timestamps show.

## 2026-09-29 (~1h 00m) ⚠️

- **~12:47** — Added the doctor finder chat widget, a floating call button and randomly picked
  doctors on the home page.
- **~14:48** — Unmuted the hero section video.

## 2026-09-28 (~2h 20m) ⚠️

- **02:45 – 04:35** — Branches section with the clinic's real address and phone numbers; renamed
  member login to patient portal; removed the membership status feature; fixed issues found in a
  live site check; larger admin and patient login pages; lighter logos, portal page metadata and
  security headers; Bangla for the Health Check-up page and gallery captions.
- **~23:57** — Drag-and-drop reordering on the Doctors admin list.

## 2026-09-27 (~5h 02m) ⚠️

- **08:12 – 09:03** — Renamed the template to south-apollo-web, fixed a race when tables are first
  created and pinned the Vercel region to Singapore.
- **09:37 – 11:54** — Header logo work (dark variant, sizing, responsive), the "Find the Right
  Doctor" hero illustration, the booking button in the mobile header and a colour theme matched to
  the logo.
- **14:08 – 14:40** — English and Bangla interface, with the same header and footer on every page.
- **22:20 – 23:42** — Health Check-up packages page and the bilingual Doctor Finder; Bangla hero,
  About, Vision and History text; doctor and check-up previews on the home page.

## 2026-09-22 (~1h 13m)

- **21:08 – 22:21** — One command to start the database and dev server; product photo manager
  update with a 5:4 crop; rich text blog editor; hero legibility, height and focus controls;
  gallery update.

## 2026-09-17 (~38m) ⚠️

- **08:30 – 09:08** (~38m) — Fixed a real bug in `lib/products.js`: `updateProduct()` always
  wrote `image` even though its only caller (the basic-info save form) never supplied one,
  silently nulling a product's cover photo on every unrelated name/price/category save; added a
  real regression test to `scripts/smoke-test.js` (via a small module-alias loader) that
  exercises the actual product code directly instead of duplicating its logic. Compared
  `docs/site-content-sections-extended.md` against the live codebase and corrected two
  inaccuracies found in it. Read `docs/team-people-internals.md` and built the People/Teams/Team
  Members split for real: a standalone people directory, a `PersonSelect` type-to-search
  combobox, a duplicate-active-membership guard, independent team-level/member-level "former"
  flags with a current/former switcher on the public `/team` page, a URL-persisted team filter on
  the admin list, and a shared `MemberCard` — backfilling every existing `team_members` row into
  its own `people` row idempotently, verified against both local and live production data. Read
  `docs/whatsapp-cta-internals.md` and added a WhatsApp group-invite-link override across all
  three "Chat on WhatsApp" call sites, fixing a latent broken-link edge case in the footer CTA
  along the way. **Two commits 8 minutes apart badly understate this session** — it covered two
  full feature builds (a real relational schema split with a live data migration, plus a separate
  settings feature), each independently built, local-tested (build/lint/smoke-test/live browser),
  and verified on production before moving to the next.

## 2026-09-15 (~30m) ⚠️

- **~08:17** — Compared `docs/hero-partners-about-gallery-internals.md` against the live codebase
  and closed every gap found, in 5 separately-approved steps: client-side image compression
  before crop (fixing a pre-existing object-URL bug along the way); Partners gained
  `display_order` and a clickable-card link field; Gallery's crop pipeline was restricted to
  9:16/16:9 with a new `aspect_ratio` column, tag usage counts, debounced search, and a wider
  infinite-scroll margin; Gallery's home preview was rebuilt as a doubled-track marquee
  (replacing the old fade carousel) and its lightbox rewritten with scroll-zoom,
  double-click-to-2.2×, drag-to-pan, pinch, and a real focus trap, backed by a new
  `/api/gallery-photos` route; About/Vision & Mission/History gained three content-shape parsers
  that upgrade plain admin-typed text into card/timeline/icon-list layouts when it matches that
  shape, retiring History's manual milestones CRUD in favor of detecting dated paragraphs
  directly in the body. Single commit floored at 30 minutes — this was a full day's work across
  five independently built-and-verified sub-projects, each tested live in a real browser session
  and cleaned up before the next began; the real time here is easily several times what the
  single commit implies.

## 2026-09-11 (~30m) ⚠️

- **~16:04** — Overhauled SEO metadata site-wide: every public route now goes through one shared
  `buildPageMetadata()` builder instead of each hand-rolling its own subset, adding canonical URLs
  and Open Graph/Twitter images to most of the site for the first time. Replaced a static OG
  placeholder image that had literally been shipping "YOUR_BUSINESS_NAME" to anyone who shared a
  link with a real dynamic PNG route rendering the actual business name/tagline. Added Article and
  Product JSON-LD structured data. Caught and fixed two real bugs during the work: the sitemap
  listed the Premium-only Membership page unconditionally, pointing crawlers at a page that 401s
  on lower tiers; and the new OG-image route itself 401'd because its extensionless URL fell
  through `proxy.js`'s static-asset matcher. Single commit floored at 30 minutes — likely
  understates the real time given the number of routes touched and the two bugs chased down.

## 2026-09-08 (~30m) ⚠️

- **~00:44** — Rebuilt the Gallery feature: tags and an optional taken date, automatic upload
  compression, a Pinterest-style masonry public page with infinite scroll/filter chips/search and
  a zoomable lightbox, and an auto-advancing home page preview carousel. How It Works steps
  gained a curated icon picker; Partners' "Trusted By" strip became bordered cards with a hover
  effect; History gained a real vertical timeline once milestones are added, falling back to the
  plain block otherwise. Separately, made the Home Page Layout "Fill browser width" setting apply
  to Gallery/Blog/Team/News & Events (previously home-page-only), and added a global
  horizontal-scroll safeguard that immediately caught and fixed a real mobile nav overflow on all
  four pages. Two commits 28 seconds apart, floored as one 30-minute session — the commit's own
  description of everything verified live through the real admin UI makes clear this was a much
  longer session than that.

## 2026-09-04 (~2h 48m) ⚠️

- **11:40 – 13:27** (~1h 47m) — Built the Home Page Layout system (Default/Custom/Sidebar
  presets, drag-and-drop section reorder, a Fill-browser-width toggle shared across all three
  layouts); added the Sidebar Layout preset with an adjustable aside position and multi-select
  aside content (News & Events/Blog/Reviews); grouped Home Page Layout, Section Text, and Site
  Navigation under one "Layout" admin menu; made "Products" the generic label everywhere
  (Feature Config, Home Page Layout, Section Text) instead of the old "(Add-ons)" wording;
  overhauled Site Navigation with drag-and-drop reorder, a typo-proof destination picker, and
  live "switched off" status flags on nav items.
- **17:20 – 18:21** (~1h 01m) — Replaced the single hero with a full multi-slide carousel
  (`hero_slides` table; admin list/reorder/new/edit; autoplay, swipe, keyboard nav, Ken Burns
  pan, a segmented progress bar) with optional per-slide background video; caught and fixed two
  real bugs during end-to-end testing (a shared reorder component silently breaking its own
  aria-labels for a different data shape; a migration that could poison its own transaction on a
  brand-new deployment); moved local Postgres to port 5436 to resolve a clash with another
  project's container; pushed 11 commits and deployed to Vercel production for the first time
  this session; added two more production hero slides (a generated News & Events image, a
  generated Blog video) directly against the live database, since Vercel's Secret-type env vars
  aren't retrievable via the CLI; mirrored production's full database down to local for parity,
  which surfaced a Postgres 16 vs. 17 version mismatch; built `npm run db:pull-prod` to make that
  repeatable on demand; fixed a `.gitignore` bug that had silently excluded
  `.env.example`/`.env.local.example` from version control since the project began. **This
  session's commit count badly understates the real time** — most of the second block was
  interactive production verification (deploys, smoke tests, live browser testing, a manual
  database dump/restore) that leaves no commit trail at all, on top of the usual squashed-commit
  undercount.

## 2026-09-03 (~3h 49m)

- **07:07 – 09:14** (~2h 10m) — Hero section mobile fixes (image/heading collision, optional
  mobile-specific hero image, iterated on in-flow vs. behind-text placement); shipped Vision &
  Mission and History as new optional home page modules; added image upload (left/right/behind
  text) to About Us; extracted the shared `ImageTextSection`/`ImageTextSectionForm` components;
  documented the pattern in `developer-notes.md`.
- **16:30 – 17:12** (~1h 12m) — Added the business name to the admin login page; created this
  work log.

## 2026-09-02 (~2h 14m) ⚠️

- **~11:59** — Added multi-photo product galleries (up to 8 photos/product) with crop, rotate,
  and aspect-ratio cropping; direct-to-Blob upload; admin photo manager; public lightbox. Single
  commit, floored at 30 min — the largest single feature in the whole log, real time here is
  very likely several times that.
- **21:04 – 22:19** (~1h 44m) — Rolled the crop/rotate/straighten tool out to all 12 admin image
  forms (previously Products-only); fixed a real production race in product cover-photo
  selection; fixed the product photo lightbox close button; validated crop output against a
  silent-broken-upload edge case; documented the day's work.

## 2026-08-20 (~1h 22m)

- **00:31 – 00:35** — Made the site fully admin-editable: hero, logo, legal pages, social links,
  nav, admin panel text; fixed a table-creation race that had broken the prod build.
- **17:39 – 17:57** — Changed the pricing CTA copy to "Get my free quote"; added the launch
  to-do list and drafted two booking-service icons.

## 2026-08-19 (~30 min)

- **~20:05** — Added self-serve Feature Config, redesigned compare-plans, updated pricing.

## 2026-08-17 (~1h 34m)

- **02:00 – 02:04** — Added the AI content assistant, booking system, and Premium
  commerce/trust features; fixed a production build failure (DB `search_path`).
- **~19:01** — Added self-serve AI Assistant settings (API key + on/off toggle).
- **~21:46** — Rebranded as the Falcon Web Suite demo site, with Plans, pricing, and hero
  visuals.

## 2026-08-16 (~31 min)

- **21:29 – 21:30** — Updated the project intake form and added the Falcon Web features
  profile; added Vercel Blob image uploads across every admin CRUD feature; fixed home page nav
  anchors landing under the sticky header.

## 2026-08-15 (~2h 39m) ⚠️

- **08:45 – 10:54** — Added Team/Team Members (public "Meet our team" section), Membership
  (admin CRUD + status verification), Partners (CRUD + "Trusted By" strip), News & Events
  (CRUD + public pages); made the admin nav bar responsive and grouped into dropdowns; migrated
  Stats and How It Works off static config to CRUD; added a back-to-top button, the Gallery
  feature, the Team "show on home" toggle + full `/team` page, and a team demo seed script;
  fixed a real hydration error on `/admin/analytics`. 13 commits in ~2 hours — likely close to
  real time, but on the dense side.

## 2026-08-14 (~40 min)

- **19:13 – 19:23** — Closed 10 feature gaps found from a generalized-template comparison;
  added Burgundy and Onyx Gold as the 7th/8th color themes.

## 2026-08-12 (~3h 00m)

- **17:35 – 17:48** — Removed the stale default Next.js favicon and scaffold icons; added
  developer/author credit.
- **18:53 – 20:40** — Added the enquiry submissions inbox + admin dashboard stats, site
  analytics (visit tracking, world map, country filter), the blog section + CRUD, products CRUD,
  cookie consent + SEO basics + a branded error page, the Contact Us info section, 6 selectable
  color themes; fixed header nav (scroll-to-top, spacing, mobile overflow); renamed the project
  from falcon-app to falcon-web (app + local Docker DB); updated the tutorial doc.

## 2026-08-11 (~2h 34m) ⚠️

- **~10:52** — Added `CLAUDE.md` with the initial falcon-app project brief.
- **13:02 – 14:06** — **Full initial Next.js scaffold: auth, admin panel, home page** (single
  commit — this is the single most understated entry in the whole log, a scaffold like this
  realistically took hours, not the ~1h34m this cluster shows); master color theme system;
  client project profile intake form; developer tutorial + C4 Level 3 diagram; real
  product/portfolio photos and Trustpilot/Google review badges.
- **~17:03** — Added `.vercel` to `.gitignore`.

---

## Cumulative

| Date | Estimated | Cumulative |
|---|---:|---:|
| 2026-08-11 | 2h 34m | 2h 34m |
| 2026-08-12 | 3h 00m | 5h 34m |
| 2026-08-14 | 0h 40m | 6h 14m |
| 2026-08-15 | 2h 39m | 8h 53m |
| 2026-08-16 | 0h 31m | 9h 24m |
| 2026-08-17 | 1h 34m | 10h 58m |
| 2026-08-19 | 0h 30m | 11h 28m |
| 2026-08-20 | 1h 22m | 12h 50m |
| 2026-09-02 | 2h 14m | 15h 04m |
| 2026-09-03 | 3h 49m | 18h 53m |
| 2026-09-04 | 2h 48m | 21h 41m |
| 2026-09-08 | 0h 30m | 22h 11m |
| 2026-09-11 | 0h 30m | 22h 41m |
| 2026-09-15 | 0h 30m | 23h 11m |
| 2026-09-17 | 0h 38m | 23h 49m |
| 2026-09-22 | 1h 13m | 25h 02m |
| 2026-09-27 | 5h 02m | 30h 04m |
| 2026-09-28 | 2h 20m | 32h 24m |
| 2026-09-29 | 1h 00m | 33h 24m |
| 2026-11-30 | 1h 32m | 34h 56m |
| 2026-12-03 | 0h 30m | 35h 26m |
| 2026-12-07 | 6h 21m | 41h 47m |
| 2026-12-08 | 0h 30m | 42h 17m |
| 2026-12-30 | 0h 30m | **42h 47m** |

**Running total: ~42h 47m** across 24 working days (2026-08-11 → 2026-12-30) — a floor, not a
ceiling, per the caveats above. Not counted: work with no commit. Add a new dated entry per work
session going forward; keep the newest at the top.
