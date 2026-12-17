# Kumar Harsh | Freelance AI Engineer

Source for [kumarharsh.in](https://kumarharsh.in): a small, fast, static portfolio in a clean, minimal style: Inter type, an off-white page, soft pastel cards and a blue primary button. The home page is one scrolling page with every section on it; the deeper pages share the same header, footer and styles.

## Pages

| Route | File | What it is |
| --- | --- | --- |
| `/` | `index.html` | One page with every section: a hero with a Hire me button, a sample Honey chat in a product window, then Work (`#work`: three featured projects and a list of more), Services (`#services`), About (`#about`), Writing (`#writing`), Songs (`#songs`) and Contact (`#contact`). Each links to its deep page, which keeps the full detail |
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
- Every page shares one header (sticky, with the nav pointing at the home sections `/#work`, `/#services`, `/#about`, `/#writing`, `/#contact`), a light phone menu and one footer. On the inner pages, `.dk.lt` bands are soft and light; the Honey case-study header and the services estimator stay dark.
- A form that composes an email carries the `data-mailto` attribute. `site.js` only listens to `form[data-mailto]`. The home page's hero **Hire me** button is a plain `mailto:` link (`.hero-cta a.btn-fill`) with a prefilled subject and body, so change the address or wording there.
- The contact form and the estimator open a pre-written email to hello@kumarharsh.in. There is no backend.

### Home page

`/` is one page of plain HTML with no framework. From the top: a hero (six small icon chips, the headline with a highlighted phrase, a short intro, **Hire me** and **See my work** buttons, and two hand-drawn doodles that hide below 1140px), a product-style window showing a sample Honey conversation, then the sections listed in the table above.

- `src/home.css` styles the home page only. The shared tokens (colours, `--font`, buttons, form fields) live in `src/site.css`; use them rather than new hex values.
- `src/home.js` is a small songs player. It builds the `ol.songs` list from `src/songs.json`, looks up a 30-second preview and cover for each song from Apple's public iTunes API, and plays one at a time. If a preview is missing or the lookup is blocked, the row points to Spotify and shows a message instead. Without JavaScript the page still shows everything else.
- To change the songs, edit `src/songs.json` (`title`, `artist`, `spotify`; add `apple` with a track id to pin an exact preview).
- The featured project cards (`.wcard`) and the list of more projects (`.mlist`) are written in place in `index.html`. The full set of eleven projects is on `/work/`.
- The sections' copy is written in place from the deep pages (`/work/`, `/services/`, `/about/`, `/writing/`, `/contact/`). When you change a claim there, change it here too.
- The Contact section's form (`#cform`) works like the one on `/contact/`: it opens a pre-written email.
- The doodles and the Honey window are drawn in the page itself (inline SVG and HTML), so they need no image files. The chat in the window is a sample, and its caption says so.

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
- `public/fonts/` holds the self-hosted Inter variable font files (latin and latin-ext, SIL Open Font License, licence included). The `@font-face` rules sit at the top of `src/site.css`.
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
