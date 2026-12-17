# Kumar Harsh | Freelance AI Engineer

Source for [kumarharsh.in](https://kumarharsh.in): a small, fast, static portfolio in a classic, editorial style: Bodoni Moda display headlines with Inter for body text and UI, a warm ivory page with a soft champagne glow, deep navy links, a warm-black ink, hairline section rules, muted pastel tiles, ink pill buttons and one dark contact panel. The home page is one scrolling page with every section on it; the deeper pages share the same header, footer and styles.

## Pages

| Route | File | What it is |
| --- | --- | --- |
| `/` | `index.html` | One page with every section: a hero with a Hire me button, a product window where a sample Honey chat plays out, then Work (`#work`: a bento of three featured projects and a list of more), Services (`#services`), About (`#about`), Writing (`#writing`), Songs (`#songs`) and Contact (`#contact`). Each links to its deep page, which keeps the full detail |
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

`/` is one page of plain HTML with no framework. From the top: a hero (a Bodoni headline whose italic closing phrase is underlined by a hand-drawn orange swash that draws itself once, a short intro, **Hire me** and **See my work** buttons, and two fine line-art doodles that only show on screens 1440px wide or more), a product-style window with a sample Honey conversation, then the sections listed in the table above.

- `src/home.css` styles the home page only. The shared tokens (colours, `--font`, `--display`, `--ease`, buttons, form fields) live in `src/site.css`; use them rather than new hex values.
- The header is a floating glass pill (`.hbar` and `.hdr` in `src/site.css`). Primary buttons (`.btn-fill`) are ink; blue is kept for text links.
- `src/home.js` has two small jobs. It plays the Honey chat once when the window scrolls into view (messages arrive, typing dots show, the reminder list ticks). The finished conversation is plain HTML, so it shows at once with no JavaScript or with reduced motion, and the window keeps its size while it plays. It also runs the songs player: it builds the `ol.songs` list from `src/songs.json`, looks up a 30-second preview and cover for each song from Apple's public iTunes API, and plays one at a time. If a preview is missing or the lookup is blocked, the row points to Spotify and shows a message instead.
- To change the songs, edit `src/songs.json` (`title`, `artist`, `spotify`; add `apple` with a track id to pin an exact preview).
- The three work tiles (`.bcard`) and the list of more projects (`.mlist`) are written in place in `index.html`. Each tile has a small drawing of its project made from HTML and SVG, so no image files are needed. The full set of eleven projects is on `/work/`.
- The sections' copy is written in place from the deep pages (`/work/`, `/services/`, `/about/`, `/writing/`, `/contact/`). The About band repeats the three numbers on `/about/`. When you change a claim there, change it here too.
- The Contact section's form (`#cform`) works like the one on `/contact/`: it opens a pre-written email. It sits in a dark panel; its field colours are set under `.ct` in `src/home.css`.
- The chat in the window is a sample, and its caption says so.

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
- `public/fonts/` holds the self-hosted variable fonts: Inter (latin and latin-ext) for body and UI, and Bodoni Moda (latin, upright and italic, optical-size axis) for display headlines. Both are SIL Open Font License, licences included. Small serif text uses a lower optical size (`opsz` 16 to 18) so the hairlines stay legible; large headlines use 30. The `@font-face` rules sit at the top of `src/site.css`.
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
