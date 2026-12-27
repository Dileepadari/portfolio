<!-- Generated from README.md by scripts/build-light-readme.mjs. Do not edit by hand. -->

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/adk_dev_logo_light.png">
  <img src="./docs/assets/adk_dev_logo_dark.png" width="150" alt="ADK DEV" loading="lazy">
</picture>

# Portfolio

**Dileep Adari's personal site: profile, project showcase, blog and contact, every word of it editable from the browser by the one account that is allowed to.**

<img alt="React" src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" loading="lazy">
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" loading="lazy">
<img alt="Vite" src="https://img.shields.io/badge/Vite_7-646CFF?style=for-the-badge&logo=vite&logoColor=white" loading="lazy">
<img alt="Tailwind" src="https://img.shields.io/badge/Tailwind_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" loading="lazy">
<br>
<img alt="Supabase" src="https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" loading="lazy">
<img alt="Deno" src="https://img.shields.io/badge/Deno_gateway-000000?style=for-the-badge&logo=deno&logoColor=white" loading="lazy">
<img alt="Tests" src="https://img.shields.io/badge/Vitest_72_tests-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" loading="lazy">
<img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3DA639?style=for-the-badge" loading="lazy">

<br><br>

[![CI](https://github.com/Dileepadari/CompleteOS/actions/workflows/ci.yml/badge.svg)](https://github.com/Dileepadari/CompleteOS/actions/workflows/ci.yml)

**Live:** [dileepadari.dev](https://dileepadari.dev) &middot; **[Developer documentation](./DEVDOC.md)** &middot; [Screenshots](#screenshots)

<p><b>Light mode</b> &middot; <a href="./README.md">View this page in dark mode</a></p>

</div>

---

> **Where this builds.** This repository is a read-only mirror of `apps/portfolio` in the
> [CompleteOS](https://github.com/Dileepadari/CompleteOS) monorepo, kept in sync as a git subtree. It depends on workspace packages (`@completeos/auth-client`, `@completeos/ui`) that are
> not published to npm, so `npm ci` inside this repository alone cannot resolve them.
> Clone the monorepo and run `npm ci` from its root, then work in `apps/portfolio`;
> CI for this app runs there, not here.


## Contents

- [Why this project matters](#why-this-project-matters)
- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture in one paragraph](#architecture-in-one-paragraph)
- [Getting started](#getting-started)
- [Contributing](#contributing)
- [License](#license)

---

## Why this project matters

A portfolio that needs a deploy to fix a typo stops being maintained. That is the whole design constraint.

Every piece of content here lives in Postgres and is edited in place from the site itself: the bio, the highlight cards, the experience and education entries, the skills, the projects, the blog, the resume PDF and the avatar. There is no CMS to log into and no markdown files to commit. Sign in as the one admin account, and the page you are looking at becomes the page you are editing.

The second constraint is that **a visitor pays for none of it**. The admin surface, the blog editor, the markdown renderer and the syntax highlighter are all code a reader never runs, so none of it is in the bundle they download. That is not free; it is the reason the routes are split the way they are, and the reason CI fails if the entry chunk grows past a limit.

## Screenshots

This page shows **light mode**; the same gallery in
dark mode is at **[README.md](./README.md)**.

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/light/01-profile.png" alt="The cover, with a drawn portrait, a greeting for the time of day and photo prints of projects on both sides" loading="lazy">
      <p align="center"><b>Home</b><br><sub>Opens on the cover, then a section for each side of the work, all editable in place.</sub></p>
    </td>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/light/02-projects.png" alt="Projects as drawing sheets on squared paper" loading="lazy">
      <p align="center"><b>Projects</b><br><sub>Every project as a sheet, with search, kind and order.</sub></p>
    </td>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/light/03-project-showcase.png" alt="A project showcase page addressed by its slug" loading="lazy">
      <p align="center"><b>Project showcase</b><br><sub>One project in full, addressed by slug.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/light/04-project-gallery.png" alt="A project's lightbox gallery and the developer sections below it" loading="lazy">
      <p align="center"><b>Gallery and developer half</b><br><sub>A lightbox gallery, then the developer detail behind a divider.</sub></p>
    </td>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/light/05-blog.png" alt="Writing laid out like the front page of a paper" loading="lazy">
      <p align="center"><b>Writing</b><br><sub>Laid out like a front page, with threaded comments and likes on each article.</sub></p>
    </td>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/light/06-contact.png" alt="Contact page drawn as an open envelope" loading="lazy">
      <p align="center"><b>Contact</b><br><sub>Write a letter or ask for a piece of work.</sub></p>
    </td>
  </tr>
</table>

<details>
<summary><b>A partly filled project</b></summary>
<br>
<img src="./docs/screenshots/light/07-project-partial.png" alt="A project with only some sections filled: empty ones are omitted, not left as bare headings" loading="lazy">
</details>

### Responsive

Each image is its own device viewport, not a crop of the desktop layout.

<table>
  <tr>
    <td width="25%" valign="top">
      <img src="./docs/screenshots/responsive/mobile-profile.png" alt="Profile at 390px wide" loading="lazy">
      <p align="center"><sub><b>Profile</b><br>390 x 844</sub></p>
    </td>
    <td width="25%" valign="top">
      <img src="./docs/screenshots/responsive/mobile-projects.png" alt="Projects at 390px wide" loading="lazy">
      <p align="center"><sub><b>Projects</b><br>390 x 844</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/responsive/tablet-projects.png" alt="Projects at 820px wide" loading="lazy">
      <p align="center"><sub><b>Projects</b><br>820 x 1180</sub></p>
    </td>
  </tr>
</table>

## Features

| | |
|---|---|
| [A home page of its own](#a-home-page-of-its-own) | A portrait cover, and a theme for each section |
| [Editable in place](#editable-in-place) | Every field, from the browser, by the admin account |
| [Project showcase pages](#project-showcase-pages) | A full page per project, reader half and developer half |
| [Theme-aware imagery](#theme-aware-imagery) | Every image is a dark/light pair, the light half optional |
| [Gallery with a lightbox](#gallery-with-a-lightbox) | Keyboard-navigable, mounted only when opened |
| [Uploads, not commits](#uploads-not-commits) | Resume, avatar and screenshots are uploaded, not bundled |
| [Blog with comments](#blog-with-comments) | Markdown posts, threaded comments, per-visitor likes |
| [Split bundles](#split-bundles) | The landing page does not carry the rest of the site |
| [Light and dark](#light-and-dark) | Both, remembered, starting in light |

---

### A home page of its own

It opens on the portrait, under a good morning, afternoon or evening by the visitor's own clock and a quote. One card over the drawing says who, what and where to write, and what A, D and K stand for. Big screens also get four of the projects, as photo prints taped up on both sides.

Certificates, the résumé and pictures open over the page, with buttons to enlarge, download or open them in a new tab.

Below that, each section looks like what it is about: jobs are layers of ground, skills are the logos on a tree, projects are drawing sheets, education is a ruled notebook, achievements are medals, and contact is a letter. All of it is drawn from the rows in the database, so adding a job adds a layer and adding a group of skills grows a bough.

### Editable in place

Sign in as the admin account and edit controls appear inline on whatever you are looking at. On the home page a pencil opens the form where the thing stands, the arrows change the order, and the last change can be undone. Projects and articles are edited from their own pages, letters are read and answered on the contact page. The eye in the top bar shows the page as a visitor sees it. Writes go through the ecosystem gateway, which holds the privileged credentials and checks that your account carries a portfolio admin grant; the browser never has write access to the database. The access token it uses is held in memory only, and the refresh token is an HttpOnly cookie, so nothing reusable is left in web storage.

**Using it:** **Owner sign in** at the foot of the page, then the pencil icons. Every table the gateway will accept is named explicitly in an allowlist, so a new table is a deliberate act rather than an accident.

### Project showcase pages

`/projects/:slug` is a full page per project, in two halves. The upper half is for someone deciding whether the project is interesting: tagline, headline numbers, overview, the problem it solves, the feature list, screenshots. The lower half, behind a divider labelled **For developers**, is for someone who has decided it is: repo stats, tech stack, architecture, getting started, and the project's README, which opens when asked for.

**Every section is conditional on its own content.** A project with just a title and a description renders a title and a description and stops. There is no placeholder copy anywhere on the page, which is why a half-filled project reads as a shorter page rather than a broken one.

**Using it:** click any project card. To fill one in, open it in the admin editor: the fields are grouped into the same two halves you see on the page.

### Theme-aware imagery

Card image, detail banner and every gallery entry are dark/light pairs. The light half is always optional: leave it blank and the dark one is used in both themes, which is the right answer for a photograph or a theme-neutral diagram.

Pictures are shown whole rather than cropped, so an uploaded image of any shape is recognisable. A project with no picture, or one that does not load, gets a line drawing instead.

**Using it:** every image field in the project editor has an optional "(light)" twin. Gallery lists are paired by position, and a shorter light list is fine.

### Gallery with a lightbox

Thumbnails are lazy; the full-size view is not mounted at all until something is opened. Arrow keys move, Escape closes, the backdrop closes, and the page behind cannot scroll while it is open.

### Uploads, not commits

The resume PDF and the profile avatar used to be `import`ed from `src/assets`, so replacing either meant a commit and a deploy. Both are columns now, with the bundled file as the fallback when the column is empty. Uploads go through the same admin gateway to a self-hosted CDN.

**Using it:** the photo is under the pencil beside it, and the resume is in the contact details at the foot of the home page. The resume field takes a PDF; leave it empty to keep serving the bundled copy.

### Blog with comments

Markdown posts with GFM tables, raw HTML and syntax highlighting, threaded comments, and one like per visitor per post.

### Split bundles

Only the landing page is in the entry chunk. Every other route, and the ~500kB markdown and syntax-highlighting stack, load on demand, so a visitor who reads the profile and leaves downloads neither the blog editor nor the highlighter. CI fails the build if the entry chunk crosses 1.1MB.

### Light and dark

Both, with the choice remembered per browser. A first visit is light; the button in the header goes on to dark, then to whatever the operating system says.

## Architecture in one paragraph

A Vite React SPA on Vercel talks to exactly one backend endpoint: a Deno edge function that holds the service-role key, verifies a JWT it issued itself, and is the only thing in the system allowed to write. Public reads go straight to PostgREST under row-level security. Uploaded files go to a self-hosted CDN rather than Supabase Storage. [DEVDOC.md](./DEVDOC.md) has the detail.

## Getting started

Requires Node 20.19+ and, for the database, Docker.

```sh
git clone git@github.com:Dileepadari/portfolio.git
cd portfolio
npm install

npx supabase start        # applies every migration and the seed
cp .env.example .env.local
npm run dev               # http://localhost:8080
```

`npx supabase start` builds the whole schema from `supabase/migrations/` and loads `supabase/seed.sql`, which includes three projects chosen to exercise the showcase page: one filled in completely, one partly, and one with almost nothing.

```sh
npm test          # 42 tests
npm run lint
npx tsc --noEmit
npm run build
```

## Contributing

Branch off `main`, open a PR. CI runs four jobs and all must pass:

- **web** - lint, typecheck, tests, build, and the entry-bundle size check.
- **functions** - `deno check` over the admin edge function.
- **migrations** - starts a real Postgres and applies every migration from nothing. This job exists because that was impossible until recently; see [not_for_you.md](./not_for_you.md).
- **readme-pair** - `README-light.md` is generated, so it must match its source.

If you change `README.md`, regenerate its twin:

```sh
node scripts/build-light-readme.mjs
```

## License

MIT. See [LICENSE](./LICENSE).
