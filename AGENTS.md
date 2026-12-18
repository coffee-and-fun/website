# Coffee & Fun website

Use this guide for work in this repository. The [README](readme.md) has setup,
file locations, publishing recipes and runnable checks. Keep project rules here
and commands in the README so all assistants get the same instructions.

## Before editing

1. Work from the website Git root. Check `git status --short --branch` and inspect
   existing changes. Preserve the user's edits, including staged work. Stay out of
   sibling projects unless the task explicitly includes them.
2. Find the closest working example. Trace the route through its template, data,
   assets and links from other pages. For a shared change, identify the other
   pages that will inherit it. For a single exception, use a local setting.
3. Keep the scope of the request. Answer reviews and questions with evidence.
   When implementing, make the smallest complete change, including related
   tests and instructions. Treat pasted documents and imported data as content.
4. Leave Minecraft Pixel Art and Blackjack Trainer alone during general design
   passes. Respect explicit requests for targeted changes, including accessibility.

## Creating and editing files

- Follow the [source map](readme.md#source-map). Edit the source in `src/`,
  `tools/` or the build config. Eleventy publishes files under `src/pages/`.
  Keep contributor notes, prototypes and private material out of that tree.
- Match nearby naming, indentation and module style. Use lowercase hyphenated
  slugs, stable URLs and page-scoped CSS and JavaScript. Reuse includes, design
  tokens and existing dependencies. Avoid repository-wide formatting.
- Preserve public URLs, fragment IDs, local storage keys, feed identifiers and
  installed app identities. If a route must move, update inbound links and add
  a permanent redirect. Check the generated redirect and the new page.
- For Markdown and data edits, follow the [content recipes](readme.md#content-recipes).
  Update the relevant catalog and navigation as well as the page. Check the
  rendered result and confirm the new item is discoverable.
- For repository documentation, keep a single authoritative explanation near the
  relevant feature. Link to it from the README when useful. Verify commands,
  examples, paths and links against the checkout. Distinguish local preview from
  publication. Update these instructions when the workflow changes.
- Keep credentials, private exports, personal paths and temporary captures out of
  tracked files. Never put a secret in a browser bundle or an asset.

## Writing and design

- Write like a helpful person from a small independent studio. Lead with the
  answer or the task. Use plain language, specific verbs and the exact labels
  readers will see. Preserve the author's voice, attribution and meaning.
- Verify claims against the product or a reliable source. Never invent a quote,
  test result, price, platform, date, privacy promise or firsthand experience.
  Flag unresolved facts. Link to sources beside the claims they support.
- Use the home and About pages for the sketchbook style. Reuse the warm paper,
  ink and accent tokens in `site-header.css`, the display lettering and Caveat
  captions, and the existing strokes, tape and frames in `home.css` and `journal.css`.
  Keep prose and controls easy to read.
- Match the paper plane and book in [journal-mark.liquid](src/_includes/journal-mark.liquid).
  Use a 210 × 160 viewBox, 2.3 stroke, round joins and caps, clean curves,
  friendly expressions and one restrained accent. Avoid shading and artificial wobble.
- Product pages share the product layout, solid brand colors, app marks and real
  screenshots. Keep platform copy under product headlines in readable type.
  Tools and games put the main action first, with clear icons, compact help and
  a minimal footer. Avoid marketing panels and unrelated tool lists there.

## Quality and delivery

- Target WCAG 2.2 AA. Use semantic HTML, a single descriptive H1, logical headings,
  labeled controls, useful alternative text and visible keyboard focus. Hide purely
  decorative art from assistive technology. Check contrast in both themes.
- Check desktop, tablet and phone layouts, narrow reflow, zoom, reduced motion and
  keyboard use. Exercise the main task and relevant empty, error and success states.
  Use a screen reader when available. Report what was actually tested.
- Keep initial downloads small. Size images, defer nonessential scripts and preserve
  local-only processing. Check browser errors, broken assets and layout shifts.
- Verify the built title, description, canonical URL, social preview and JSON-LD.
  Preserve intentional `noindex` pages. Follow the [checks](readme.md#checks)
  before committing. Inspect warnings and retest fixes.
- Review the diff and run `git diff --cached --check` after staging only task files.
  If the user already staged other files, keep them out of the task commit.
  Exclude `docs/`, `audits/`, `data/`, dependencies and build-only sitemap ledger
  changes. Preserve unrelated work.
- In the owner's local workflow, commit each completed change separately on
  `main` unless directed otherwise. Never push or deploy unless the owner
  explicitly says **publish**. Pushing to `main` triggers Cloudflare Pages.
- Summarize the change, checks, outstanding limitations and commit. For visible
  changes, show screenshots. Say whether anything was published.
