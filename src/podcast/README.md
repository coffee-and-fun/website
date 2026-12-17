# Coffee & Fun Podcast

## Post an episode

Edit [data.json](./data.json). Add one object to the `episodes` array or update an existing preview. Use a stable, unique lowercase slug. The newest published date wins, regardless of array order.

Here’s a starter for a video episode. Replace the sample content, add your 11-character YouTube ID and change `status` to `published` when it’s ready.

```json
{
  "slug": "your-episode-title",
  "status": "hidden",
  "number": 1,
  "date": "2026-12-16",
  "title": "Your episode title",
  "summary": "One or two sentences for the player and episode list.",
  "description": "A longer introduction for the show notes.",
  "duration": "PT28M15S",
  "youtubeId": "",
  "segments": ["coffee-tasting", "app-updates"],
  "notes": ["One thing we learned while making this episode."],
  "chapters": [{"time": "00:00", "title": "Welcome"}],
  "links": [{"label": "Coffee & Fun", "url": "https://www.coffeeandfun.com/"}]
}
```

- `hidden` keeps a draft out of the site, feed and sitemap.
- `upcoming` shows a title, illustration, summary and expandable preview. The recording stays private.
- `published` creates the episode page at `/podcast/<slug>/`, updates the podcast page, structured data and sitemap, and adds audio to the feed. A future date does not schedule a release. Keep the slug unchanged after release because it’s also the RSS identifier.

## Add media

Use a full HTTPS URL or a path starting with `/`. Files placed in `src/assets/` are served under `/assets/`. For longer recordings, use your media host’s direct file URL. Published media needs a date in `YYYY-MM-DD` format.

| Format | Fields |
| --- | --- |
| YouTube | Set `youtubeId` to the ID from the video URL. The embed loads when someone presses Play. |
| Hosted video | Use `videoUrl` for the MP4 or WebM and `captionsUrl` for its WebVTT captions. Leave `youtubeId` empty. For remote captions, allow this website to fetch the video and captions through CORS. |
| Audio | Set `audioUrl`, `audioMimeType` (typically `audio/mpeg`) and `audioBytes` (an integer). Get the exact file size with `wc -c < episode.mp3`. Audio can accompany either video format. |
| Transcript | Set `transcriptUrl` and optionally `transcriptMimeType` such as `text/html` or `text/vtt` for RSS. |

The player uses `duration` before playback. Use ISO 8601 such as `PT42M` or `PT1H2M3S`. Chapter times accept `MM:SS` and `HH:MM:SS`. Descriptions and notes are plain text.

Use the segment IDs in `segments` at the top of the file. Optional `coffee` fields include `name`, `origin`, `roaster` and `url`. For custom artwork set `artwork`, `artworkAlt`, `artworkWidth` and `artworkHeight`. Remove the `sketch` field to use the image on the card, or choose a sketch from `src/_includes/journal-mark.liquid`. The previews use `pour-over`, `roast` and `tabs`.

## Show settings

`show.theme` is a short instrumental for the page before the first release. It stays out of RSS and the episode archive. Remove it to hide the player before launch. `show.intro` is the introduction below the title. Latest posts come from the first three entries in the Blog index.

Set the live subscription links in `show.platforms`. Empty links are hidden. A hosted `rss` URL replaces the local feed. Otherwise, Eleventy generates `/podcast/feed.xml` and displays the RSS button once a published episode has audio. Before submitting the feed, review `show.ownerEmail`, language, category, explicit status and the square `feedArtwork`. Use a media host that supports HTTPS, HEAD requests and byte ranges.

## Check your changes

Run `node --test tools/tests/podcast.test.cjs` for isolated test builds. Run `npm run build` to regenerate the site. The development server watches the JSON. A build also removes stale generated episode pages after a slug change, deletion or retraction.
