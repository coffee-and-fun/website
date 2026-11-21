const fs = require('node:fs');
const path = require('node:path');
const { buildPodcast } = require('./build.cjs');

// Eleventy retains old output files between builds. Retracting an episode must
// also remove its old page before the existing sitemap scans the output tree.
module.exports = function podcastPlugin(config) {
	const source = path.join(__dirname, 'data.json');
	config.addWatchTarget(source);
	config.on('eleventy.before', ({ dir }) => {
		const podcast = buildPodcast(JSON.parse(fs.readFileSync(source, 'utf8')));
		removeStalePodcastPages(path.join(dir.output, 'podcast'), podcast);
	});
};

function removeStalePodcastPages(output, podcast) {
	if (!fs.existsSync(output)) return;
	const published = new Set(podcast.published.map((episode) => episode.slug));
	for (const entry of fs.readdirSync(output, { withFileTypes: true })) {
		if (!entry.isDirectory() || published.has(entry.name)) continue;
		const file = path.join(output, entry.name, 'index.html');
		if (!fs.existsSync(file)) continue;
		const html = fs.readFileSync(file, 'utf8');
		// Only remove a previously generated podcast episode, never unrelated files.
		if (
			/"@type"\s*:\s*"PodcastEpisode"/.test(html) &&
			html.includes(`${podcast.url}${entry.name}/`)
		) {
			fs.unlinkSync(file);
			if (fs.readdirSync(path.dirname(file)).length === 0) fs.rmdirSync(path.dirname(file));
		}
	}
	const feed = path.join(output, 'feed.xml');
	if (
		podcast.externalFeed &&
		fs.existsSync(feed) &&
		fs.readFileSync(feed, 'utf8').includes(`${podcast.url}feed.xml`)
	)
		fs.unlinkSync(feed);
}
module.exports.removeStalePodcastPages = removeStalePodcastPages;
