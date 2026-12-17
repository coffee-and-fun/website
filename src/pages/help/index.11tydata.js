// Keep every guide searchable, even before it is added to an article's sidebar.
module.exports = {
	eleventyComputed: {
		guideGroups({ help }) {
			const groups = new Map();
			for (const guide of help.guides) {
				const slug = guide.category[0];
				const product = help.products[slug];
				if (!groups.has(slug)) {
					groups.set(slug, {
						slug,
						name: product?.name || guide.app,
						sketch: product?.sketch || 'guide',
						guides: []
					});
				}
				groups.get(slug).guides.push(guide);
			}
			return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
		}
	}
};
