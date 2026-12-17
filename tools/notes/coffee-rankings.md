# Coffee leaderboard

The Eleventy template `src/pages/coffee.liquid` generates `/coffee/`, `/coffee/pour-over/`,
`/coffee/flat-white/`, and `/coffee/cold-brew/`. All reviews, scores, and comments are static HTML.
JavaScript adds filtering, URL state, instant brew switching, dialogs, and cup animations.

## Add a review

Add one object to `coffees` in `src/_data/coffees.json`, following an existing sample. Replace the
fictional names, comments, episode, bag image, and example.com links. Set `placeholder` to `false`
for real coffees. Remove the samples when ready. Use stable, unique URL-safe slugs. Put bag photos
in `src/assets/images/coffee/` and reference their site-relative paths.

Use review keys `pour-over`, `flat-white`, and `cold-brew`; omit styles that have not been tasted.
Scores must be numbers from 1 to 10. Overall scores average the reviewed styles. An optional numeric
`overall` overrides that average; explain it in `overallReason`. Equal averages use the newest
`dateTried` (ISO YYYY-MM-DD), with slug order as a final deterministic tie-break. The displayed
score has one decimal; sorting retains the average's precision.

Prices are numeric amounts per bag in USD (not price per gram). Omit the price or use null when
unknown. Tasting notes, origin choices, counts, and last-updated dates derive from the entries. The
`episode` object is optional; when present, supply its number, title, and real episode URL. Gifted
entries show a disclosure. The optional `methodology.tasters` field introduces the hosts. Each
recipe uses the corresponding brew key for its drawing. Replace the general brewing descriptions
with your recipes when ready.

The podcast promo points to the newest published episode or, before launch, the upcoming episodes when available. Sample cards label fictional episode numbers and omit shop and episode links.

## Submission endpoint

The support page embeds Google Forms; it does not expose a custom form handler for these fields.
`/api/coffee-submissions` is a **placeholder endpoint**, not an implemented API.
`submission.configured` stays `false` until a real handler is deployed. With that setting, the form
prepares a draft in the sender’s email app and keeps their entries on the page. They can also use the
direct email link. Without JavaScript, “Send us coffee” opens the same email address.

Configure `submission.endpoint` with the deployed handler and set `configured` to `true`. The
handler must accept a JSON POST with name, roaster, email, website, coffees, roastLevel, brewStyle,
country, message, and honestReview (`"on"`), validate server-side, handle spam/rate limits, and
return a successful HTTP status with JSON `{ "ok": true }` only after accepting the submission.
Cross-origin handlers must allow the site origin and JSON Content-Type. A failed or timed-out
request keeps the form contents. The success view is only shown after confirmed acceptance. Never
put a shipping address in the data or template.

## Search and indexing

Query parameters: `q`, `roast`, `origin`, repeated `note`, `price` (`under-15`, `15-20`, `over-20`),
`podcast=1`, and `sort` (`newest`, `price`, `az`; default top-rated). Multiple tasting notes use AND
matching. Ranks refer to the full brew-style ranking, even when filtered or sorted. The default
ranking displays places 1–3 as medal cards and continues with compact rows from place 4.
Searches, filters and alternate sorts use rows for every match and keep the original medals.
Open any card or row for the full tasting notes.

Each brew route has its own title, description, canonical, and structured collection data. Query
views canonicalize to the style route. Sample-only datasets use `noindex, follow` and are
automatically omitted by the existing sitemap builder. Real reviews enable indexing on rebuild.
Fictional entries never receive structured ratings or ItemList entries.

## Verify

Run `npm run build`, then `node --test tools/tests/coffee-rankings.test.cjs`. Preview with
`npm run preview` and open `/coffee/`. Verify the four routes with JavaScript disabled, URL
reload/back navigation, combined filters, keyboard disclosures, the mobile filter sheet, reduced
motion, and modal validation/focus return. To enable live form submissions, test the real handler
separately before changing `configured`.
