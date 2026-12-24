// Shared by the Liquid image descriptions and the offline card renderer.
const products = require('./products.json');
const toolInfo = require('./toolInfo.json');
const weeks = require('./fplPicks.json');

const cards = Object.fromEntries(Object.values(products).map(app => ['/' + app.slug + '/', app]));

// Match the solid paper behind each tool's SVG mark.
const tones = {
  charcoal: ['#101010', '#ffda73', '#fff9ed'],
  plaster: ['#e9e4dc', '#24231f', '#756d62'],
  mint:   ['#b5ead5', '#125343', '#52bb95'],
  blue:   ['#bcdaff', '#173f7b', '#709ee9'],
  peach:  ['#ffbea5', '#732916', '#ec7656'],
  butter: ['#ffde83', '#683010', '#f39c3d'],
  lilac:  ['#d9ccff', '#4a2981', '#a886ef']
};

for (const [url, tool] of Object.entries(toolInfo)) {
  if (!tool.coverLines) continue;
  const [background, accent, stroke] = tones[tool.coverTone || tool.tone];
  cards[url] = {
    displayName: tool.coverTitle,
    portrait: tool.coverPortrait,
    panelDrawing: tool.panelDrawing || tool.drawing,
    mark: '/assets/images/marks/' + url.slice(1, -1) + '.svg',
    brand: { background, foreground: '#332219', accent, stroke },
    coverLines: tool.coverLines
  };
}

const football = {
  brand: { background: '#174f3d', foreground: '#fff5ec', accent: '#b5ead5', stroke: '#ffda87', wordmark: 'light' },
  logoDrawing: 'free-kick',
  panelDrawing: 'keeper'
};
cards['/fpl/'] = {
  ...football,
  displayName: 'The Algorithm',
  coverLines: ['AI picks for Fantasy Premier League', 'See the lineup and captain each gameweek']
};
for (const week of weeks) {
  cards['/fpl/gameweek-' + week.gameweek + '/'] = {
    ...football,
    displayName: 'FPL Gameweek ' + week.gameweek + ' Picks',
    coverLines: ['Fantasy Premier League lineup', week.formation + ' · Captain ' + week.captain.name]
  };
}

module.exports = cards;
