// Tiny static server for previewing the built site in docs/.
// Usage: node tools/serve-docs.mjs [port]
import http from 'http';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const port = Number(process.argv[2]) || 8743;
const root = path.resolve('docs');
const types = {
	'.html': 'text/html',
	'.css': 'text/css',
	'.js': 'text/javascript',
	'.json': 'application/json',
	'.png': 'image/png',
	'.webp': 'image/webp',
	'.jpg': 'image/jpeg',
	'.svg': 'image/svg+xml',
	'.woff2': 'font/woff2',
	'.mp3': 'audio/mpeg',
	'.m4a': 'audio/mp4',
	'.ogg': 'audio/ogg',
	'.mp4': 'video/mp4',
	'.webm': 'video/webm',
	'.vtt': 'text/vtt',
	'.xml': 'application/xml',
	'.webmanifest': 'application/manifest+json'
};

http
	.createServer((req, res) => {
		let p = decodeURIComponent(req.url.split('?')[0]);
		if (p.endsWith('/')) p += 'index.html';
		let file = path.join(root, p);
		if (!file.startsWith(root)) {
			res.writeHead(403);
			res.end();
			return;
		}
		if (!fs.existsSync(file) && fs.existsSync(path.join(file, 'index.html'))) {
			file = path.join(file, 'index.html');
		}
		const type = types[path.extname(file)] || 'application/octet-stream';
		// Media controls need byte ranges for seeking in the local preview.
		if (/^(audio|video)\//.test(type) && fs.existsSync(file)) {
			const size = fs.statSync(file).size;
			const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
			const headers = { 'content-type': type, 'accept-ranges': 'bytes' };
			let start = 0;
			let end = size - 1;
			if (range) {
				start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
				if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
				if (start > end) {
					res.writeHead(416, { 'content-range': `bytes */${size}` });
					return res.end();
				}
				headers['content-range'] = `bytes ${start}-${end}/${size}`;
			}
			headers['content-length'] = end - start + 1;
			res.writeHead(range ? 206 : 200, headers);
			if (req.method === 'HEAD' || !size) return res.end();
			const stream = fs.createReadStream(file, { start, end });
			res.on('close', () => stream.destroy());
			stream.on('error', () => res.destroy()).pipe(res);
			return;
		}
		fs.readFile(file, (err, data) => {
			if (err) {
				res.writeHead(404, { 'content-type': 'text/html' });
				fs.readFile(path.join(root, '404.html'), (e2, nf) => res.end(e2 ? 'Not found' : nf));
				return;
			}
			// gzip text responses like production (GitHub Pages) does
			const compressible = /text|javascript|json|xml|svg|manifest/.test(type);
			if (compressible && /gzip/.test(req.headers['accept-encoding'] || '')) {
				zlib.gzip(data, (e3, zipped) => {
					res.writeHead(200, { 'content-type': type, 'content-encoding': 'gzip' });
					res.end(e3 ? data : zipped);
				});
				return;
			}
			res.writeHead(200, { 'content-type': type });
			res.end(data);
		});
	})
	.listen(port, () => console.log(`serving docs/ on http://localhost:${port}`));
