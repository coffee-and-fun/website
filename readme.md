# Coffee & Fun

[coffeeandfun.com](https://www.coffeeandfun.com/) is the home of Coffee & Fun’s
apps, browser extensions, free tools, games, articles, help guides and podcast.
Eleventy 3 builds a static site from Liquid, Markdown and shared data. PostCSS
compiles Tailwind CSS 4 and daisyUI 5.

[Run locally](#run-locally) · [Blog posts](#blog-posts) · [Help guides](#help-guides) ·
[Products and tools](#products-tools-and-games) · [Social previews](#social-previews) ·
[Checks](#checks) · [Agent instructions](AGENTS.md)

## Run locally

Use Node.js 22 and npm with the committed lockfile. Browser checks also need
Chrome or Chromium. Run commands in the directory containing `package.json`.
The examples use a POSIX shell.

```sh
npm ci
npm run dev
```

Open the address printed by Eleventy. For a production preview, stop the
development server first. Both builds write to `docs/`.

```sh
npm run build
npm run preview -- 8744
```

Open [localhost:8744](http://localhost:8744/). If the `coffee-docs` preview is
already running there, reuse it after building. The preview serves files from
disk. Run the checks in a second terminal. Without a port argument, the preview
server defaults to 8743.

## Source map

| Task | Start here |
| --- | --- |
| Page or route | [src/pages/](src/pages/) and [Eleventy config](eleventy.config.mjs) |
| Shared header, footer, layouts and drawings | [Includes](src/_includes/) and [templates](src/_includes/templates/) |
| Catalogs, authors, product details and redirects | [Site data](src/_data/) |
| Styles | [Tailwind input](src/assets/css/coco.css) and [page CSS](src/assets/css/pages/) |
| Interactions | [Page scripts](src/assets/js/pages/) |
| Artwork, app marks and screenshots | [Images](src/assets/images/) |
| Build helpers, audits and tests | [Tools](tools/), [audits](tools/audits/) and [tests](tools/tests/) |

`docs/` contains the generated website. Keep contributor documentation in this
README or alongside the relevant source, outside `src/pages/`. Use relative
links, give commands a working directory and test examples before committing.

## Content recipes

For an edit, find the existing page and search for its URL in `src/` before
changing it. Check which headings, descriptions and images come from shared
data. Keep links to existing sections working when renaming headings.
Markdown runs through Liquid and permits raw HTML, so review pasted markup
and keep template examples from executing.

### Pages and shared components

Follow [Resources](src/pages/resources.liquid) for an editorial page or
[Privacy](src/pages/privacy.liquid) for a policy. Give the page a unique title,
description and stable permalink. Use existing layouts for the head, navigation
and footer. Add a link from a relevant page so readers can reach it.

Use `{% bundledCss %}`, `{% pageCss "name" %}` and `{% pageJs "name" %}` where
the layout doesn't already include them. The last two use matching filenames
under `src/assets/css/pages/` and `src/assets/js/pages/` and add version hashes.
For theme support, follow the layout’s `themeable` and `theme-script.liquid`
pattern. Check the shared header, skip link and theme toggle on the rendered page.

Keep existing URLs when editing. For a deliberate move, update links and add
`from`, `to` and `note` to [redirects.json](src/_data/redirects.json). Use paths
with trailing slashes. The build emits both forms of the old URL in `_redirects`.
The local static preview does not apply Cloudflare redirect rules.

### Blog posts

1. Start with a [published post](src/pages/blog/psa-grade-examples.md). Save a
   lowercase, hyphenated `.md` file in [src/pages/blog/](src/pages/blog/). Match
   its `url` to the slug. Keep `layout: templates/post.liquid` and `isBlog: true`.
2. Set the actual date, category, description, reading time, tags and artwork.
   Use an `author` slug from [authors.json](src/_data/authors.json). Omission
   selects the default author. Start body headings at H2. The template adds H1.
   Store original post artwork under `src/assets/images/blog/` and set `img`
   to its public path starting with `/assets/images/blog/`.
3. Add the listing to `posts` in [blog.json](src/_data/blog.json). Keep newest
   first. The podcast page also shows the first three entries. For an edit,
   update the existing listing when its copy, link or image changes.
4. Check the article, blog search, author page and [social preview](#social-previews).

| Post field | What it controls |
| --- | --- |
| `title` | Search and sharing titles, structured headline and default artwork text |
| `cardTitle` | Visible article heading, falling back to `title` |
| `subtitle` | Optional line below the article heading |
| `socialTitle` | Optional shorter wording for the preview artwork |
| `socialImageAlt` | Full alt text for a custom cover. Supply the finished 1200 × 630 PNG in `src/assets/images/social/blog/` using the post slug. The preview renderer keeps custom covers intact. |
| `omitTitleSuffix: true` | Keeps the exact title without the company suffix on search and sharing tags |

### Help guides

1. Copy a [guide](src/pages/help/markdown-editor-getting-started.md) in
   [src/pages/help/](src/pages/help/). Keep `layout: templates/help-doc.liquid`
   and `isHelp: true`. Match the slug, `url`, product, app name and related links.
2. Add or update the entry in `guides` in [help.json](src/_data/help.json).
   The first value in its `category` array must match the guide’s `product` key.
   The Help Center uses that key to group search results. For the product
   sidebar, update the relevant `products[key].sections[].articles` list too.
3. Walk through the steps with the actual controls. State prerequisites,
   expected results and how to recover from common errors. Preserve the original
   publication date and set `updated` for a substantive revision. Check the guide
   from Help search, its sidebar and its related links.

### Products, tools and games

- **Products** use [one template](src/_includes/templates/product.liquid). Follow
  [Markdown Editor](src/pages/markdown-editor.liquid) for the route. Match
  `productKey` to [products.json](src/_data/products.json) and the permalink to
  the product slug. Check the brand colors, icon, screenshots and store links.
- **Tools and games** can start from [Flip a Coin](src/pages/flip.liquid). For
  the shared toolbar, key [toolInfo.json](src/_data/toolInfo.json) by the full
  path including both slashes. Use the matching [SVG mark](src/assets/images/marks/).
  Check keyboard and touch interaction, error handling and saved state.
- Update the relevant `apps` or `tools` entry in [apps.json](src/_data/apps.json)
  for catalog listings. Check the Apps page and any navigation or help references.

### Specialized features

- [Podcast episodes and media](src/podcast/README.md) use [data.json](src/podcast/data.json).
- [Fantasy Premier League](tools/fpl/README.md), [coffee rankings](tools/notes/coffee-rankings.md)
  and [citizenship study material](tools/notes/citizenship-study.md) have separate guides.
- [Tactical Tiles](src/pages/tactical-tiles.liquid) uses standalone CSS and a two-piece
  [sprite](src/assets/images/apps/tactical-tiles.webp) shared with its preview. Keep X
  on the left and O on the right, with one square per piece. Run
  `node --test tools/tests/tactical-tiles.test.cjs` after changing the rules or controls.
- The [Gordon Ramsay Pomodoro Timer](tools/notes/gordon-ramsay-pomodoro-timer.md) is a standalone page with its
  own header, footer and CSS. Its guide lists audio sources and includes the build prompt.
  `data-standalone` on the body tells the structure audit not to expect the shared header.
- [Tweet Cleanup](src/pages/tweet-cleanup.liquid) builds a script for review and copying.
  Test changes with `node --test tools/tests/tweet-cleanup.test.cjs` against the simulated
  profile and Likes tab. Its header, Apps listing and preview share the bluebird sticker.
- [Minecraft Pixel Art](src/pages/minecraft-pixel-art.liquid) shares its palette and block matching
  with the [preview renderer](tools/minecraft-art.mjs). Run `node --test tools/tests/minecraft-pixel-art.test.cjs`
  for transparency, material counts, dithering and guide numbers. Regenerate social previews after
  changing the sample or palette to refresh both the fox example and the card.
- [Private Line](src/pages/private-line.liquid) shares the tin cans with its [social preview](tools/private-line-art.mjs).
  Run `node --test tools/tests/private-line.test.cjs` for the invite and chat flow with simulated peers.
  To check a live connection, open the invite in a second browser, compare all ten words and send a message each way.
- [Word Clock](src/pages/word-clock.liquid) uses the same letter grid for the working clock,
  its settings preview and its sharing card. Run `node --test tools/tests/word-clock.test.cjs`
  to verify the wording and corner lights for every minute of the day.
- For the PWA, edit the [manifest](src/assets/images/social/site.webmanifest),
  [worker source](src/assets/js/service-worker.js) or [offline page](src/_includes/offline.html).
  The [build helper](tools/build-pwa.mjs) versions the homepage assets. Preserve
  separate app manifests. Test a fresh visit, offline reopening, retry and an update.

## Social previews

Include [social-preview.liquid](src/_includes/social-preview.liquid) once in the
page head, usually through its layout. Supply a concise `previewTitle`. The
[project card data](src/_data/projectCards.js) supplies app branding and tool
marks. [Free tool artwork](tools/free-tool-art.mjs) uses those marks to draw individual
posters. New blog posts can use their original artwork until the preview exists.

After adding a page or changing preview text, artwork or branding, run from the
repository root with the development server stopped.

```sh
npm run build
npm run social
npm run build
```

Regenerating the timer, Tactical Tiles, Tweet Cleanup, Minecraft Pixel Art, Private Line, Drop Dungeon and Word Clock artwork needs `dwebp` from libwebp on your path.
The site build uses the checked-in images.

The first build supplies titles and paths. The renderer creates 1200 × 630
images with the homepage lettering, studio logo and sketches or product artwork.
The final build copies them into the site. Inspect the affected images and
commit the intended changes under [src/assets/images/social/](src/assets/images/social/).
Keep original article artwork, podcast covers and episode images separate.

## Checks

Build first. Replace the sample routes with the pages affected by your change.
For shared templates, include representative pages and their listings.

```sh
npm run -s audit:structure
node tools/audits/daisy-collisions.mjs
node --test tools/tests/*.test.*
npm run sitemap:check
npm run audit:a11y -- home help/find-hidden-text-in-an-image
SEO_AUDIT_PORT=8744 npm run seo -- / /help/find-hidden-text-in-an-image/
```

The accessibility audit starts its own server and takes slugs. Lighthouse SEO
uses the running preview and takes URL paths. Check JSON-LD separately. Keep
intentional `noindex` settings on the 404, blocked and coffee ranking pages.
For screenshots, use `node tools/audits/shot.mjs audits/shots --mobile --dark home`.
Omit the flags for desktop light mode or add `--full` for the whole page.

Review `git status` before and after a build. A production build can rewrite
`tools/sitemap-lastmod.json`. If it was clean beforehand and only the build
changed it, run `git restore -- tools/sitemap-lastmod.json` after checking the sitemap.
Keep generated `docs/`, audit reports and local data out of commits.

## Working with coding agents

[AGENTS.md](AGENTS.md) holds the shared instructions for OpenAI Codex and other
agents. [Claude Code](CLAUDE.md) and [Gemini CLI](GEMINI.md) import that guide.
[GitHub Copilot](.github/copilot-instructions.md) links to it. Update the shared
guide when a convention changes so the entry files stay small.

Cloudflare Pages deploys pushes to `main`. A local commit stays local until
the owner explicitly requests publication.
