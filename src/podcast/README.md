# Coffee & Fun Podcast

## Home-page design reused

The source review used `src/pages/index.liquid`, `home.css`, `site-header.css`, and the shared
header, navigation and footer partials.

- Cream `#fef5ec`, paper `#fffaf5`, ink `#332219`, coffee brown `#653d27`, and the red cup accent
  `#942e2d`.
- The home page's system sans-serif body and card-heading font. Its current hero uses Pacifico and
  its annotations use Caveat; the podcast's no-script requirement takes precedence, including scoped
  navigation/footer font overrides.
- The existing `home-wrap` (1040px, 18px mobile gutters), `home-button`, `home-button-outline`,
  `home-announcement`, `home-bento`, `home-tile`, and `home-tile-copy` classes. Cards retain 22px
  corners, soft shadows and comfortable padding; section spacing is 44–56px.
- The same header/footer includes, trailing ↗ links, casual lowercase section titles, and ♡
  sign-off. Other pages retain their existing styles.

## Add or update an episode

Edit **`src/podcast/data.json`**. This is the only content source. The old `src/_data/podcast.json`
has been migrated here; `src/_data/podcast.js` only prepares it for Eleventy.

1. Copy an existing object in `episodes` and give it a permanent unique lowercase, hyphenated `slug`
   and a `title`.
2. Fill in the real date (`YYYY-MM-DD`), number, summary, full description/notes and known media.
   Set `status` to `published` when released. `upcoming` shows a preview only; `hidden` removes it
   from the page, episode routes, structured data, feed and sitemap. Published episodes sort by date
   descending. Dates left empty sort last.
3. Optional fields may be omitted or empty. `duration` is ISO 8601 (for example `PT42M` or
   `PT1H2M3S`). Use the segment IDs `coffee-tasting`, `app-updates`, `research`, and `fun`. Chapter
   times use `MM:SS` or `HH:MM:SS`. Descriptions and notes are plain text; newlines are preserved.
   Add links as `{ "label": "…", "url": "https://…" }`.
4. `youtubeId` is the 11-character ID, not a full URL. For audio, set `audioUrl`, **`audioBytes` to
   the actual file size in bytes**, and `audioMimeType` (usually `audio/mpeg`). Published media
   needs a date. Invalid media metadata fails the build with an explanatory message.
5. Images use `artwork`, `artworkAlt`, `artworkWidth` and `artworkHeight`. Use WebP/AVIF for the
   page and accurate intrinsic dimensions. The existing SVG originals have WebP derivatives; the
   first-pour image no longer contains an obsolete launch badge.
6. Run `npm run build`. The latest section, cards, `/podcast/<slug>/`, JSON-LD, RSS and sitemap
   update automatically. The plugin also watches the JSON in development and removes previously
   generated episode pages after an episode is hidden, deleted or renamed. Keep released slugs
   stable: they are also feed GUIDs.

`transcriptUrl` adds a transcript link. Optional `transcriptMimeType` (for example `text/html` or
`text/vtt`) also adds a podcast transcript entry to RSS. Coffee fields can be independently omitted;
the roaster link appears only with `coffee.url`.

## Platforms and RSS

Only the existing YouTube channel is known. The owner confirmed that nothing is published yet; all
three original entries remain upcoming filler. Their original descriptions, notes and the first
episode's originally planned date are preserved. No recording, roaster, duration, release number or
subscription URL was invented.

Put real subscription URLs in `show.platforms`. Empty platform URLs are hidden. If an audio host
provides RSS, put its URL in `show.platforms.rss`; it is used for subscribing/copying and replaces
the local feed.

Without an external feed, Eleventy generates `/podcast/feed.xml`. The RSS button appears
automatically when at least one published audio episode has a valid enclosure. Until then the XML is
a channel-only feed, not a podcast ready for submission. Apple requires at least one episode. Set
`show.ownerEmail` to a real contact before submitting; check the language, category and
explicit-content settings. The feed uses the supplied 1400×1400 PNG `show.feedArtwork` for
podcast-directory compatibility, while the website serves WebP. Episode-specific `feedArtwork` is
optional and should also meet the directory's artwork rules. Your media host must support public
HTTPS, HEAD and byte-range requests.

Sources:
[Apple podcast RSS requirements](https://podcasters.apple.com/support/823-podcast-requirements),
[PodcastSeries](https://schema.org/PodcastSeries),
[PodcastEpisode](https://schema.org/PodcastEpisode).

## Checks

Run `node --test tools/tests/podcast.test.cjs` for isolated Eleventy builds covering upcoming, hidden,
unordered published, media-rich, missing-field and external-feed cases, episode canonicals/sitemap,
RSS enclosures, safe escaping and stale-output cleanup. Test content stays in temporary folders.

The page uses native audio, a click-to-load `youtube-nocookie.com` facade, and a tiny enhancement
script. Without JavaScript, all episode content remains present, video thumbnails link to YouTube,
and the whole episode list remains available. Filter chips and clipboard buttons only appear when
their behavior is available.
