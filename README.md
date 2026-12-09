# Kumar Harsh | Freelance AI Engineer

Source for [kumarharsh.in](https://kumarharsh.in): a small, fast, static portfolio set in Cormorant Garamond and Hanken Grotesk, with one red dot as the only accent. The home page opens on a dark, player-style first screen.

## Pages

| Route | File | What it is |
| --- | --- | --- |
| `/` | `index.html` | Home: a dark player-style first screen (sidebar, quick picks, now-playing bar, brief matcher), then selected work, services, process, reviews, toolkit |
| `/work/` | `work/index.html` | Contact sheet and a filterable index of all ten projects |
| `/work/honey/` | `work/honey/index.html` | Honey case study, with a live provider-outage demo |
| `/services/` | `services/index.html` | Services and the scope estimator |
| `/services/ai-agents/`, `/rag/`, `/mvp-sprint/`, `/ai-reliability/` | `services/<slug>/index.html` | One landing page per service, each with FAQs |
| `/writing/` | `writing/index.html` | Index of articles |
| `/writing/<slug>/` | `writing/<slug>/index.html` | Three articles on WhatsApp agents, LLM failover and build timelines |
| `/about/` | `about/index.html` | Story, career timeline, how I work, recommendations |
| `/contact/` | `contact/index.html` | Brief form and other ways to reach me |

Each page is plain HTML with its content written in place, so editing a sentence means editing that file. No framework is needed to render them.

- `src/site.css` holds the styles shared by every page. Anything specific to one page sits in that page's `<style>`.
- `src/site.js` holds all behaviour: the phone menu, the work filter, the outage demo, the estimator and the contact form. Each block only runs on pages that contain its markup.
- The contact form and the estimator open a pre-written email to hello@kumarharsh.in. There is no backend.

### Home first screen

The top of `/` is a light, minimal music player: a short headline and brief box on the left; on the right a pastel circle in which the current project's line-art draws itself, with a red dot orbiting its ring. Below, a full-width waveform is the timeline (one segment per project, a red playhead sweeps across it) over a numbered chapter strip. It uses the site's own paper and ink and the standard site header, so it reads as part of the page.

- `src/home.css` styles it. Every rule is scoped under `.app`, so it cannot leak into the other pages. The only accent is the site's red (header dot, playhead, orbit dot, current chapter tick and number).
- `src/home.js` adds the player and the brief matcher. Play, previous and next sit under the project name; clicking the circle also toggles play. On the waveform, hover previews a project, and click or drag picks one. An invisible range input gives keyboard and screen-reader control. On wide screens, clicking a chapter selects it and clicking the current one opens it. Without JavaScript the page still shows the headline, every project link and the service links.
- The waveform is drawn on a canvas from the number of rows, so it needs no per-project markup. The bars are seeded, so they look the same on every load. With reduced motion on, nothing animates and the playhead stays at the start of each segment.
- The ten chapter rows (`li.trk`) and the four service links (`nav.svc`) are plain HTML in `index.html`. Each carries `data-tags` (words the matcher looks for); rows also carry `data-h` (circle hue), `data-stack` and optionally `data-np` (longer subtitle for the player). **To add or change a project, edit its row there**; the player, waveform and matcher read from the markup, so there is no second list to update. A project's icon is the same SVG used on `/work/`.
- The brief matcher is not a language model. It scores the words a visitor types against each row's `data-tags` in the browser and builds a pre-written email. Nothing is sent anywhere.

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
- Counts such as "ten projects" and "Four of ten" and "68+ repositories" appear on several pages. Search for them when they change.
- Career dates live on `/` and `/about/`.
- Timelines (10–14 days, 2–3 weeks, 1–2 weeks) appear on `/services/`, the four service pages and `/writing/how-long-to-build-an-ai-agent/`. Change them together.
- Article dates are in each article's byline, its JSON-LD, `public/feed.xml` and `public/sitemap.xml`.

## Say hello

[hello@kumarharsh.in](mailto:hello@kumarharsh.in) · [LinkedIn](https://www.linkedin.com/in/kumarharshn/) · [X](https://x.com/bhaksaalaa) · [GitHub](https://github.com/haarsh24)
