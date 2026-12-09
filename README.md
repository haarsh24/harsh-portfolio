# Kumar Harsh | Freelance AI Engineer

Source for [kumarharsh.in](https://kumarharsh.in): a small, fast, static portfolio set in Cormorant Garamond and Hanken Grotesk, with one red dot as the only accent. The home page is one scrolling page with every section on it; the deeper pages stay as they are.

## Pages

| Route | File | What it is |
| --- | --- | --- |
| `/` | `index.html` | One page with every section: a turntable first screen with a brief matcher, then a row of numbers, and short Work (`#work`, three featured projects), Services (`#services`), About (`#about`), Writing (`#writing`) and Contact (`#contact`) sections. Each links to its deep page, which keeps the full detail |
| `/work/` | `work/index.html` | Contact sheet and a filterable index of all eleven projects |
| `/work/honey/` | `work/honey/index.html` | Honey case study, with a live provider-outage demo |
| `/work/changelens/` | `work/changelens/index.html` | ChangeLens case study (code change impact analysis, runs on your computer) |
| `/services/` | `services/index.html` | Services and the scope estimator |
| `/services/ai-agents/`, `/rag/`, `/mvp-sprint/`, `/ai-reliability/` | `services/<slug>/index.html` | One landing page per service, each with FAQs |
| `/writing/` | `writing/index.html` | Index of articles |
| `/writing/<slug>/` | `writing/<slug>/index.html` | Three articles on WhatsApp agents, LLM failover and build timelines |
| `/about/` | `about/index.html` | Story, career timeline, how I work, recommendations |
| `/contact/` | `contact/index.html` | Brief form and other ways to reach me |

Each page is plain HTML with its content written in place, so editing a sentence means editing that file. No framework is needed to render them.

- `src/site.css` holds the styles shared by every page. Anything specific to one page sits in that page's `<style>`.
- `src/site.js` holds all behaviour: the phone menu, the sticky header and the nav's scroll-spy, the work filter, the outage demo, the estimator and the contact form. Each block only runs on pages that contain its markup.
- Every page shares one header (sticky, with the nav pointing at the home sections `/#work`, `/#services`, `/#about`, `/#writing`, `/#contact`), a light phone menu and one footer. Plain `.dk` bands on the inner pages are light via `.dk.lt`; only the Honey outage demo and the services estimator stay dark.
- A form that composes an email carries the `data-mailto` attribute. `site.js` only listens to `form[data-mailto]`, so the home page's brief matcher (`#brief`) is not mistaken for it.
- The contact form and the estimator open a pre-written email to hello@kumarharsh.in. There is no backend.

### Home page

`/` is one page. The first screen is a light, minimal turntable: a short headline and brief box on the left; on the right a line-drawn record with a tonearm, the project that is "playing", and a plain tracklist. Below it, in order: proof (numbers, past employers), then the sections **Work**, **Services**, **About**, **Writing** and **Contact**, then the shared footer. Each section is a condensed version of its deep page and links to it, so every existing URL stays live for search.

- `src/home.css` styles it. The first screen is scoped under `.app` and the sections under `.pg`, so neither leaks into the other pages. The only accent is the site's red.
- `src/home.js` adds the player (play, previous, next, scrubber, hover preview, click the record to play or pause) and the brief matcher. Without JavaScript the page still shows the headline, every project link, the service links and all the sections.
- The eleven tracklist rows (`li.trk`) and the four service links (`nav.svc`) are plain HTML in `index.html`. Each carries `data-tags` (words the matcher looks for); rows also carry `data-h` (label hue), `data-stack` and optionally `data-np` (longer subtitle for the player). The Work section lists the same ten projects as `li.wk-i` rows and reuses each project's SVG from its record label. **To add or change a project, edit its `li.trk` row and its `li.wk-i` row.** The dial has one tick per row, so adding or removing a row also means adding or removing a `.mj` tick in the `.fx` SVG.
- The sections' copy is written in place from the deep pages (`/work/`, `/services/`, `/about/`, `/writing/`, `/contact/`). When you change a claim there, change it here too. The Contact section's form (`#cform`) works like the one on `/contact/`.
- The brief matcher is not a language model. It scores the words a visitor types against each row's `data-tags` in the browser and builds a pre-written email. Nothing is sent anywhere.
- The home page's Work section shows three featured projects (Honey, ChangeLens, Memory), all with the class `wk-feat`. The full list of eleven is in the player's tracklist and on `/work/`. The service chips under the headline (`nav.svc`) are hidden but kept, because the matcher reads them.
- The player opens on Songs and has a Projects / Songs switch above the list. Clicking a project row only selects it; a Live demo, View code or Case study button appears on hover, focus or tap, so nothing navigates by accident. The songs are in `src/songs.json` as `{ "title": "...", "artist": "...", "spotify": "<track link>" }` (the Spotify link is only for the Open link; `"apple": "<iTunes track id>"` is optional and pins an exact version). An empty list removes the switch and loads nothing extra. When the page loads on Songs, it asks Apple's free iTunes Search API for each song's album art and 30-second preview, plays it with a plain `<audio>` element, and sets the lock-screen controls through the Media Session API. Previews are 30 seconds because full songs cannot be hosted or embedded without a licence or a visible video player.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # outputs dist/, one folder per route
npm run preview  # serve the built site
```

`vite.config.ts` lists every page in `build.rollupOptions.input`. When you add a page, add it there and to `public/sitemap.xml`. A new article also goes in `public/feed.xml` and the Writing list on `/` and `/writing/`.

Vercel builds the site with `vite build` and serves `dist/`.

## Site files

- `404.html` is shown for any unknown URL (Vercel serves it automatically).
- `public/` holds the favicon, the touch icon, `og.png` (the 1200 by 630 share card), `robots.txt`, `sitemap.xml` and `feed.xml` (RSS for `/writing/`).
- `public/fonts/` holds the self-hosted Cormorant Garamond and Hanken Grotesk files (SIL Open Font License, licences included). The `@font-face` rules sit at the top of `src/site.css`.
- `vercel.json` adds security headers, long caching for `/assets/` and `/fonts/`, and trailing slashes on routes.
- Canonical URLs, the sitemap and the JSON-LD use `https://www.kumarharsh.in`, because the bare domain redirects to `www`. If you flip that redirect in Vercel, change them to match.

## Content to keep current

- The arch illustration on `/about/` stands in for a portrait. Swap it for a photo when you have one.
- Counts such as "eleven projects" and "Four of eleven" and "68+ repositories" appear on several pages. Search for them when they change.
- Career dates live on `/` and `/about/`.
- Timelines (10–14 days, 2–3 weeks, 1–2 weeks) appear on `/services/`, the four service pages and `/writing/how-long-to-build-an-ai-agent/`. Change them together.
- Article dates are in each article's byline, its JSON-LD, `public/feed.xml` and `public/sitemap.xml`.

## Say hello

[hello@kumarharsh.in](mailto:hello@kumarharsh.in) · [LinkedIn](https://www.linkedin.com/in/kumarharshn/) · [X](https://x.com/bhaksaalaa) · [GitHub](https://github.com/haarsh24)
