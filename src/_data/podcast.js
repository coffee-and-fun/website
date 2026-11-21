const { buildPodcast } = require('../podcast/build.cjs');

module.exports = () =>
	buildPodcast(
		JSON.parse(
			require('node:fs').readFileSync(
				require('node:path').join(__dirname, '../podcast/data.json'),
				'utf8'
			)
		)
	);
