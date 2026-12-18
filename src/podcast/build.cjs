const ORIGIN = 'https://www.coffeeandfun.com';
const SHOW_URL = `${ORIGIN}/podcast/`;
const clean = (value) => (typeof value === 'string' ? value.trim() : '');
const absolute = (value) => (value ? new URL(value, ORIGIN).href : '');
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const xml = (value) =>
	String(value ?? '').replace(
		/[<>&"']/g,
		(char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[char]
	);
const optional = (key, value) => (value === '' || value == null ? {} : { [key]: value });

function durationSeconds(value) {
	if (!value) return 0;
	const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value);
	if (!match || !match.slice(1).some(Boolean))
		throw new Error(`Podcast: invalid ISO duration ${value}`);
	return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
}
function durationLabel(seconds) {
	return [
		Math.floor(seconds / 3600) ? `${Math.floor(seconds / 3600)} hr` : '',
		Math.floor((seconds % 3600) / 60) ? `${Math.floor((seconds % 3600) / 60)} min` : '',
		seconds % 60 ? `${seconds % 60} sec` : ''
	]
		.filter(Boolean)
		.join(' ');
}
function checkUrl(value, label, local = true) {
	if (value && !(local && /^\/(?!\/)/.test(value)) && !/^https:\/\//.test(value))
		throw new Error(
			`Podcast: ${label} must be an HTTPS URL${local ? ' or a root-relative path' : ''}.`
		);
}
function schemaForEpisode(episode, show) {
	const thumbnail = episode.artwork || show.artwork;
	const media = {
		name: episode.title,
		...optional('description', episode.description || episode.summary),
		...optional('uploadDate', episode.date ? `${episode.date}T00:00:00Z` : ''),
		...optional('duration', episode.duration),
		...optional('thumbnailUrl', absolute(thumbnail))
	};
	return {
		'@type': 'PodcastEpisode',
		'@id': `${episode.url}#episode`,
		'url': episode.url,
		'name': episode.title,
		...optional('episodeNumber', episode.number),
		...optional('datePublished', episode.date),
		...optional('duration', episode.duration),
		...optional('description', episode.description || episode.summary),
		...optional('image', absolute(thumbnail)),
		'partOfSeries': { '@id': `${SHOW_URL}#series` },
		...(episode.audioUrl
			? {
					associatedMedia: {
						'@type': 'AudioObject',
						...media,
						'contentUrl': absolute(episode.audioUrl),
						'encodingFormat': episode.audioMimeType,
						'contentSize': String(episode.audioBytes),
						'embedUrl': `${episode.url}#audio`
					}
				}
			: {}),
		...(episode.videoUrl
			? {
					video: { '@type': 'VideoObject', ...media, 'contentUrl': absolute(episode.videoUrl) }
				}
			: episode.youtubeId
				? {
						video: {
							'@type': 'VideoObject',
							...media,
							'thumbnailUrl': `https://i.ytimg.com/vi/${episode.youtubeId}/hqdefault.jpg`,
							'embedUrl': `https://www.youtube-nocookie.com/embed/${episode.youtubeId}`,
							'url': episode.watchUrl
						}
					}
				: {})
	};
}

function buildPodcast(source) {
	const show = { ...source.show };
	for (const [key, value] of Object.entries(show))
		if (typeof value === 'string') show[key] = clean(value);
	show.platforms = Object.fromEntries(
		Object.entries(show.platforms || {}).map(([key, value]) => [key, clean(value)])
	);
	for (const [key, value] of Object.entries(show.platforms))
		checkUrl(value, `show.platforms.${key}`);
	checkUrl(show.artwork, 'show.artwork');
	checkUrl(show.feedArtwork, 'show.feedArtwork');
	// The short instrumental is a pre-launch listen, never an episode or feed item.
	let theme = null;
	if (show.theme?.audioUrl) {
		checkUrl(show.theme.audioUrl, 'show.theme.audioUrl');
		if (!clean(show.theme.title)) throw new Error('Podcast: the show theme needs a title.');
		theme = { ...show.theme, durationSeconds: durationSeconds(show.theme.duration) };
	}
	const segments = source.segments || [];
	const ids = new Set();
	const episodes = (source.episodes || [])
		.filter((episode) => episode.status !== 'hidden')
		.map((raw) => {
			const episode = { ...raw };
			for (const [key, value] of Object.entries(episode))
				if (typeof value === 'string') episode[key] = clean(value);
			if (!['published', 'upcoming'].includes(episode.status))
				throw new Error(`Podcast: unknown status for ${episode.slug}`);
			if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(episode.slug) || ids.has(episode.slug))
				throw new Error(`Podcast: invalid or duplicate slug ${episode.slug}`);
			ids.add(episode.slug);
			if (!episode.title) throw new Error(`Podcast: ${episode.slug} needs a title.`);
			if (
				episode.date &&
				(!/^\d{4}-\d{2}-\d{2}$/.test(episode.date) ||
					Number.isNaN(Date.parse(episode.date)) ||
					new Date(episode.date).toISOString().slice(0, 10) !== episode.date)
			)
				throw new Error(`Podcast: invalid date for ${episode.slug}`);
			if (episode.youtubeId && !/^[\w-]{11}$/.test(episode.youtubeId))
				throw new Error(`Podcast: invalid YouTube ID for ${episode.slug}`);
			if (episode.videoUrl && episode.youtubeId)
				throw new Error(`Podcast: use either videoUrl or youtubeId for ${episode.slug}.`);
			if (
				(episode.youtubeId || episode.videoUrl || episode.audioUrl) &&
				episode.status === 'published' &&
				!episode.date
			)
				throw new Error(`Podcast: published media needs a date for ${episode.slug}`);
			for (const field of ['audioUrl', 'videoUrl', 'captionsUrl', 'artwork', 'feedArtwork', 'transcriptUrl'])
				checkUrl(episode[field], `${episode.slug}.${field}`);
			if (
				episode.status === 'published' &&
				episode.audioUrl &&
				(!Number.isSafeInteger(episode.audioBytes) ||
					episode.audioBytes <= 0 ||
					!/^audio\/[a-z0-9.+-]+$/i.test(episode.audioMimeType || ''))
			)
				throw new Error(
					`Podcast: ${episode.slug} needs audioBytes (positive byte count) and audioMimeType for its RSS enclosure.`
				);
			episode.durationSeconds = durationSeconds(episode.duration);
			episode.durationLabel = durationLabel(episode.durationSeconds);
			episode.dateDisplay = episode.date
				? new Intl.DateTimeFormat('en-US', {
						month: 'short',
						day: 'numeric',
						year: 'numeric',
						timeZone: 'UTC'
					}).format(new Date(episode.date))
				: '';
			episode.url = `${SHOW_URL}${episode.slug}/`;
			episode.path = `/podcast/${episode.slug}/`;
			episode.watchUrl = episode.youtubeId
				? `https://www.youtube.com/watch?v=${episode.youtubeId}`
				: episode.videoUrl || '';
			episode.segmentDetails = (episode.segments || []).map((id) => {
				const segment = segments.find((item) => item.id === id);
				if (!segment) throw new Error(`Podcast: unknown segment ${id}`);
				return segment;
			});
			episode.notes = (episode.notes || []).map(clean).filter(Boolean);
			episode.chapters = (episode.chapters || [])
				.filter((chapter) => clean(chapter.time) && clean(chapter.title))
				.map((chapter) => {
					if (!/^(?:\d{1,2}:)?\d{2}:[0-5]\d$/.test(chapter.time))
						throw new Error(`Podcast: invalid chapter time for ${episode.slug}`);
					const seconds = chapter.time
						.split(':')
						.reduce((total, part) => total * 60 + Number(part), 0);
					return {
						...chapter,
						seconds,
						url: episode.youtubeId
							? `${episode.watchUrl}&t=${seconds}s`
							: episode.audioUrl || episode.videoUrl
								? `${absolute(episode.audioUrl || episode.videoUrl)}#t=${seconds}`
								: ''
					};
				});
			episode.links = (episode.links || []).filter((link) => clean(link.label) && clean(link.url));
			for (const link of episode.links) checkUrl(link.url, `${episode.slug} link`);
			const coffee = Object.fromEntries(
				Object.entries(episode.coffee || {}).map(([key, value]) => [key, clean(value)])
			);
			checkUrl(coffee.url, `${episode.slug}.coffee.url`);
			episode.coffee = coffee;
			episode.hasCoffee = Boolean(coffee.roaster || coffee.name || coffee.origin);
			episode.artworkWidth = episode.artworkWidth || 1400;
			episode.artworkHeight = episode.artworkHeight || 1400;
			return episode;
		})
		.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
	const published = episodes.filter((episode) => episode.status === 'published');
	const upcoming = episodes.filter((episode) => episode.status === 'upcoming');
	const audioEpisodes = published.filter((episode) => episode.audioUrl);
	const feedUrl = show.platforms.rss || (audioEpisodes.length ? `${SHOW_URL}feed.xml` : '');
	const platforms = [
		['youtube', 'YouTube'],
		['spotify', 'Spotify'],
		['apple', 'Apple Podcasts'],
		['rss', 'RSS']
	]
		.map(([id, label]) => ({ id, label, url: id === 'rss' ? feedUrl : show.platforms[id] }))
		.filter((platform) => platform.url);
	const series = {
		'@type': 'PodcastSeries',
		'@id': `${SHOW_URL}#series`,
		'url': SHOW_URL,
		'name': show.title,
		'description': show.description,
		'inLanguage': show.language,
		...optional('image', absolute(show.artwork)),
		'publisher': { '@type': 'Organization', '@id': ORIGIN + '/#organization', 'name': show.author, 'url': ORIGIN + '/' },
		'sameAs': platforms
			.filter((platform) => platform.id !== 'rss')
			.map((platform) => absolute(platform.url)),
		...(feedUrl ? { webFeed: absolute(feedUrl) } : {})
	};
	for (const episode of published)
		episode.schema = json({
			'@context': 'https://schema.org',
			'@graph': [series, schemaForEpisode(episode, show)]
		});
	return {
		show,
		segments,
		platforms,
		published,
		upcoming,
		latest: published[0] || null,
		theme: published.length ? null : theme,
		audioEpisodes,
		feedUrl,
		externalFeed: Boolean(show.platforms.rss),
		url: SHOW_URL,
		schema: json({
			'@context': 'https://schema.org',
			'@graph': [series, ...published.map((episode) => schemaForEpisode(episode, show))]
		})
	};
}

function renderFeed(podcast) {
	const { show, audioEpisodes } = podcast;
	const artwork = show.feedArtwork || show.artwork;
	const tag = (name, value) =>
		value === '' || value == null ? '' : `<${name}>${xml(value)}</${name}>`;
	return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:podcast="https://podcastindex.org/namespace/1.0"><channel>
${tag('title', show.title)}${tag('link', SHOW_URL)}${tag('description', show.description)}${tag('language', show.language)}${tag('copyright', show.author)}
<atom:link href="${SHOW_URL}feed.xml" rel="self" type="application/rss+xml"/>
${tag('itunes:author', show.author)}${tag('itunes:explicit', String(Boolean(show.explicit)))}<itunes:type>episodic</itunes:type>
${show.category ? `<itunes:category text="${xml(show.category)}"/>` : ''}
${show.ownerEmail ? `<itunes:owner>${tag('itunes:name', show.author)}${tag('itunes:email', show.ownerEmail)}</itunes:owner>` : ''}
${artwork ? `<itunes:image href="${xml(absolute(artwork))}"/><image>${tag('url', absolute(artwork))}${tag('title', show.title)}${tag('link', SHOW_URL)}</image>` : ''}
${audioEpisodes
	.map(
		(episode) => `<item>
${tag('title', episode.title)}${tag('link', episode.url)}<guid isPermaLink="true">${xml(episode.url)}</guid>
${tag('pubDate', new Date(episode.date).toUTCString())}${tag('description', [episode.summary, episode.description, ...episode.notes, ...episode.links.map((link) => `${link.label}: ${absolute(link.url)}`), episode.coffee.url ? `${episode.coffee.roaster || episode.coffee.name}: ${absolute(episode.coffee.url)}` : ''].filter(Boolean).join('\n\n'))}
<enclosure url="${xml(absolute(episode.audioUrl))}" length="${episode.audioBytes}" type="${xml(episode.audioMimeType)}"/>
${tag('itunes:duration', episode.durationSeconds || '')}${tag('itunes:episode', episode.number)}<itunes:episodeType>full</itunes:episodeType>${tag('itunes:explicit', String(Boolean(episode.explicit ?? show.explicit)))}
${episode.feedArtwork ? `<itunes:image href="${xml(absolute(episode.feedArtwork))}"/>` : ''}
${episode.transcriptUrl && episode.transcriptMimeType ? `<podcast:transcript url="${xml(absolute(episode.transcriptUrl))}" type="${xml(episode.transcriptMimeType)}"/>` : ''}
</item>`
	)
	.join('\n')}
</channel></rss>`;
}
module.exports = { buildPodcast, renderFeed };
