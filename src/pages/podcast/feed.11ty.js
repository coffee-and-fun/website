const { renderFeed } = require('../../podcast/build.cjs');
module.exports = class {
	data() {
		return {
			eleventyExcludeFromCollections: true,
			eleventyComputed: {
				permalink: (data) => (data.podcast.externalFeed ? false : '/podcast/feed.xml')
			}
		};
	}
	render(data) {
		return renderFeed(data.podcast);
	}
};
