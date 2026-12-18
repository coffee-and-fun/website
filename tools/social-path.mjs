// Keep existing public page and help URLs. Article previews are separate from
// their editorial artwork, so re-rendering them never overwrites a post image.
export function socialPath(url) {
	const slug = url.replace(/^\/|\/$/g, '') || 'home';
	if (slug === '404.html') return '/assets/images/social/pages/404-tournament.png';
	if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/i.test(slug)) throw new Error('Invalid social card URL: ' + url);
	const key = /^(help|blog)\//.test(slug) ? slug : 'pages/' + slug.replaceAll('/', '-');
	return '/assets/images/social/' + key + '.png';
}

// Decorative emoji belong in the article title. Canvas builds without color
// emoji fonts would otherwise print blank squares on the preview.
export function previewLabel(title) {
	return String(title).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim().replace(/\s+/g, ' ');
}
