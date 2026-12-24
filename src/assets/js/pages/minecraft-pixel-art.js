// Minecraft block palette, name, [R, G, B]
const MINECRAFT_BLOCKS = [
  { name: 'White Concrete', rgb: [207, 213, 214] },
  { name: 'Orange Concrete', rgb: [224, 97, 1] },
  { name: 'Magenta Concrete', rgb: [169, 48, 159] },
  { name: 'Light Blue Concrete', rgb: [36, 137, 199] },
  { name: 'Yellow Concrete', rgb: [241, 175, 21] },
  { name: 'Lime Concrete', rgb: [94, 169, 24] },
  { name: 'Pink Concrete', rgb: [214, 101, 143] },
  { name: 'Gray Concrete', rgb: [55, 58, 62] },
  { name: 'Light Gray Concrete', rgb: [125, 125, 115] },
  { name: 'Cyan Concrete', rgb: [21, 119, 136] },
  { name: 'Purple Concrete', rgb: [100, 32, 156] },
  { name: 'Blue Concrete', rgb: [45, 47, 143] },
  { name: 'Brown Concrete', rgb: [96, 60, 32] },
  { name: 'Green Concrete', rgb: [73, 91, 36] },
  { name: 'Red Concrete', rgb: [142, 33, 33] },
  { name: 'Black Concrete', rgb: [8, 10, 15] },
  { name: 'White Wool', rgb: [234, 236, 236] },
  { name: 'Orange Wool', rgb: [241, 118, 20] },
  { name: 'Magenta Wool', rgb: [189, 68, 179] },
  { name: 'Light Blue Wool', rgb: [58, 175, 217] },
  { name: 'Yellow Wool', rgb: [249, 198, 40] },
  { name: 'Lime Wool', rgb: [112, 185, 26] },
  { name: 'Pink Wool', rgb: [238, 141, 172] },
  { name: 'Gray Wool', rgb: [63, 68, 72] },
  { name: 'Light Gray Wool', rgb: [142, 142, 135] },
  { name: 'Cyan Wool', rgb: [21, 138, 145] },
  { name: 'Purple Wool', rgb: [122, 42, 173] },
  { name: 'Blue Wool', rgb: [53, 57, 157] },
  { name: 'Brown Wool', rgb: [114, 72, 41] },
  { name: 'Green Wool', rgb: [85, 110, 27] },
  { name: 'Red Wool', rgb: [161, 39, 35] },
  { name: 'Black Wool', rgb: [20, 21, 26] },
  { name: 'White Terracotta', rgb: [210, 178, 161] },
  { name: 'Orange Terracotta', rgb: [162, 84, 38] },
  { name: 'Magenta Terracotta', rgb: [150, 88, 109] },
  { name: 'Light Blue Terracotta', rgb: [113, 109, 138] },
  { name: 'Yellow Terracotta', rgb: [186, 133, 35] },
  { name: 'Lime Terracotta', rgb: [104, 118, 53] },
  { name: 'Pink Terracotta', rgb: [162, 78, 79] },
  { name: 'Gray Terracotta', rgb: [58, 42, 36] },
  { name: 'Light Gray Terracotta', rgb: [135, 107, 98] },
  { name: 'Cyan Terracotta', rgb: [87, 92, 92] },
  { name: 'Purple Terracotta', rgb: [118, 70, 86] },
  { name: 'Blue Terracotta', rgb: [74, 60, 91] },
  { name: 'Brown Terracotta', rgb: [77, 51, 36] },
  { name: 'Green Terracotta', rgb: [76, 83, 42] },
  { name: 'Red Terracotta', rgb: [143, 61, 47] },
  { name: 'Black Terracotta', rgb: [37, 23, 16] },
  { name: 'Oak Planks', rgb: [162, 131, 79] },
  { name: 'Spruce Planks', rgb: [115, 85, 49] },
  { name: 'Birch Planks', rgb: [196, 179, 123] },
  { name: 'Dark Oak Planks', rgb: [67, 43, 20] },
  { name: 'Stone', rgb: [126, 126, 126] },
  { name: 'Cobblestone', rgb: [127, 127, 127] },
  { name: 'Bricks', rgb: [150, 97, 83] },
  { name: 'Sand', rgb: [219, 207, 163] },
  { name: 'Sandstone', rgb: [216, 203, 155] },
  { name: 'Red Sandstone', rgb: [186, 99, 29] },
  { name: 'Netherrack', rgb: [97, 38, 38] },
  { name: 'Nether Bricks', rgb: [44, 22, 26] },
  { name: 'End Stone', rgb: [219, 223, 158] },
  { name: 'Obsidian', rgb: [15, 11, 25] },
  { name: 'Gold Block', rgb: [246, 208, 62] },
  { name: 'Iron Block', rgb: [220, 220, 220] },
  { name: 'Diamond Block', rgb: [98, 237, 228] },
  { name: 'Emerald Block', rgb: [42, 183, 67] },
  { name: 'Lapis Block', rgb: [31, 67, 140] },
  { name: 'Redstone Block', rgb: [171, 27, 9] },
  { name: 'Coal Block', rgb: [16, 15, 15] },
  { name: 'Prismarine', rgb: [99, 172, 158] },
  { name: 'Dark Prismarine', rgb: [52, 92, 75] },
  { name: 'Bone Block', rgb: [229, 225, 207] },
  { name: 'Quartz Block', rgb: [236, 230, 223] },
  { name: 'Snow Block', rgb: [249, 254, 254] },
  { name: 'Clay', rgb: [160, 166, 179] },
  { name: 'Terracotta', rgb: [152, 94, 67] },
  { name: 'Packed Ice', rgb: [141, 180, 224] },
  { name: 'Moss Block', rgb: [89, 109, 45] },
  { name: 'Mud Bricks', rgb: [137, 104, 79] },
  { name: 'Deepslate', rgb: [80, 80, 82] },
  { name: 'Tuff', rgb: [108, 109, 102] },
  { name: 'Dripstone Block', rgb: [134, 107, 92] },
  { name: 'Copper Block', rgb: [192, 107, 79] },
  { name: 'Exposed Copper', rgb: [154, 121, 89] },
  { name: 'Weathered Copper', rgb: [108, 153, 110] },
  { name: 'Oxidized Copper', rgb: [82, 162, 132] },
  { name: 'Amethyst Block', rgb: [133, 97, 168] },
  { name: 'Raw Iron Block', rgb: [166, 136, 107] },
  { name: 'Raw Gold Block', rgb: [221, 169, 46] },
  { name: 'Mangrove Planks', rgb: [117, 54, 48] },
  { name: 'Cherry Planks', rgb: [226, 178, 172] },
  { name: 'Bamboo Planks', rgb: [194, 175, 82] },
  { name: 'Crimson Planks', rgb: [101, 49, 71] },
  { name: 'Warped Planks', rgb: [43, 105, 99] }
];

// Pre-compute hex + legible text color per block
MINECRAFT_BLOCKS.forEach(b => {
  b.hex = '#' + b.rgb.map(c => c.toString(16).padStart(2, '0')).join('');
  // Pick the higher contrast ink for the numbers, independent of block matching.
  const [red, green, blue] = b.rgb.map(c => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  b.textColor = (luminance + 0.05) / 0.05 > 1.05 / (luminance + 0.05) ? '#000000' : '#ffffff';
});

const COORD_KEY = 'coffeeandfun.mcpixelart.showCoords';

// Which one-indexed lines get a number. Every fifth, always the first and the
// last, so the corners are always readable. A small build gets every line,
// since there is room for them and counting in fives is pointless at that size.
function coordStops(n) {
  const stops = new Set();
  if (n <= 16) {
    for (let i = 1; i <= n; i++) stops.add(i);
  } else {
    for (let i = 5; i <= n; i += 5) stops.add(i);
    stops.add(1);
    stops.add(n);
  }
  return [...stops].sort((a, b) => a - b);
}

function loadShowCoords() {
  try {
    const raw = localStorage.getItem(COORD_KEY);
    return raw === null ? true : raw === '1';
  } catch (e) {
    return true;
  }
}

function colorDistance(r1, g1, b1, r2, g2, b2) {
  // Weighted Euclidean, human eyes are more sensitive to green
  const rMean = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
    4 * dg * dg +
    (2 + (255 - rMean) / 256) * db * db
  );
}

function findClosestBlock(r, g, b, palette) {
  let bestDist = Infinity;
  let best = palette[0];
  for (const block of palette) {
    const d = colorDistance(r, g, b, block.rgb[0], block.rgb[1], block.rgb[2]);
    if (d < bestDist) {
      bestDist = d;
      best = block;
    }
  }
  return best;
}

const PALETTES = {
  All: MINECRAFT_BLOCKS,
  Concrete: MINECRAFT_BLOCKS.filter(b => b.name.endsWith(' Concrete')),
  Wool: MINECRAFT_BLOCKS.filter(b => b.name.endsWith(' Wool')),
  Terracotta: MINECRAFT_BLOCKS.filter(b => b.name.endsWith('Terracotta'))
};

// Leave room for coordinates and a legend on mobile browsers with small canvas limits.
function maxWidth(image) {
  return Math.min(128, Math.floor(160 * image.width / image.height));
}

function stacksLabel(count) {
  const stacks = Math.floor(count / 64);
  const rest = count % 64;
  if (!stacks) return String(count);
  return stacks + ' × 64' + (rest ? ' + ' + rest : '');
}

// The image, the guide and the shopping list all use the same numbered cells.
// Empty cells remain null and neither receive nor pass on dithering errors.
function matchBlocks(pixels, width, palette, dither = false, skipEmpty = true) {
  const cells = new Array(pixels.length / 4).fill(null);
  const counts = new Map();
  const colors = new Float32Array(pixels);
  let total = 0;
  for (let i = 0; i < colors.length; i += 4) {
    const alpha = colors[i + 3] / 255;
    if (skipEmpty && alpha < .5) continue;
    if (!skipEmpty && alpha < 1) {
      for (let c = 0; c < 3; c++) colors[i + c] = colors[i + c] * alpha + 255 * (1 - alpha);
    }
    const r = clampByte(colors[i]);
    const g = clampByte(colors[i + 1]);
    const b = clampByte(colors[i + 2]);
    const block = findClosestBlock(r, g, b, palette);
    cells[i / 4] = block;
    counts.set(block, (counts.get(block) || 0) + 1);
    total++;
    if (!dither) continue;

    // Floyd–Steinberg error diffusion. Never wrap into the next row.
    const x = (i / 4) % width;
    const below = i + width * 4;
    function spread(index, fraction) {
      colors[index] += (r - block.rgb[0]) * fraction;
      colors[index + 1] += (g - block.rgb[1]) * fraction;
      colors[index + 2] += (b - block.rgb[2]) * fraction;
    }
    if (x + 1 < width) spread(i + 4, 7 / 16);
    if (below < colors.length) {
      if (x > 0) spread(below - 4, 3 / 16);
      spread(below, 5 / 16);
      if (x + 1 < width) spread(below + 4, 1 / 16);
    }
  }
  const blocks = Array.from(counts, ([block, count]) => ({ ...block, count }))
    .sort((a, b) => b.count - a.count)
    .map((block, i) => ({ ...block, num: i + 1 }));
  const numbers = new Map(blocks.map(block => [block.name, block.num]));
  return { cells, blocks, numbers, total };
}

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function shoppingList(plan, width, height) {
  let text = 'MINECRAFT PIXEL ART - BLOCK SHOPPING LIST\n';
  text += '==========================================\n';
  text += 'Grid: ' + width + ' x ' + height + ' (' + plan.total.toLocaleString() + ' blocks)\n';
  text += 'Unique block types: ' + plan.blocks.length + '\n';
  text += 'Numbers match the build guide PNG. Empty squares need no block.\n\n';
  const nameW = Math.max(...plan.blocks.map(b => b.name.length)) + 2;
  for (const b of plan.blocks) {
    text += '#' + String(b.num).padStart(2, ' ') + '  '
      + b.name.padEnd(nameW, ' ') + String(b.count).padStart(6, ' ') + ' blocks'
      + '  (' + stacksLabel(b.count) + ')\n';
  }
  return text + '\nGenerated free at coffeeandfun.com/minecraft-pixel-art/\n';
}

// Small, original patterns suggest surface texture without affecting the match.
// Cache one tile per material for the current render, even on a 20,480-block wall.
function blockPainter(ctx, scale, shaded) {
  const tiles = new Map();
  ctx.imageSmoothingEnabled = false;
  return (block, x, y) => {
    ctx.fillStyle = block.hex;
    ctx.fillRect(x, y, scale, scale);
    if (!shaded) return;
    const material = block.name.split(' ').pop();
    if (!tiles.has(material)) {
      const tile = ctx.canvas.ownerDocument.createElement('canvas');
      tile.width = tile.height = 8;
      const ink = tile.getContext('2d');
      const planks = material === 'Planks';
      const smooth = material === 'Concrete' || material === 'Terracotta';
      ink.globalAlpha = smooth ? .035 : .08;
      for (let i = 0; i < 20; i++) {
        ink.fillStyle = i % 2 ? '#fff' : '#000';
        ink.fillRect((i * 13) % 8, (i * 7 + Math.floor(i / 3)) % 8, planks ? 4 : 1 + (i % 2), 1);
      }
      ink.globalAlpha = .06;
      ink.fillStyle = '#fff';
      ink.fillRect(0, 0, 8, 1);
      ink.fillRect(0, 1, 1, 6);
      ink.globalAlpha = .09;
      ink.fillStyle = '#000';
      ink.fillRect(0, 7, 8, 1);
      ink.fillRect(7, 1, 1, 6);
      if (planks || material === 'Bricks') {
        ink.fillRect(0, 3, 8, 1);
        ink.fillRect(2, 0, 1, 3);
        ink.fillRect(6, 4, 1, 3);
      }
      tiles.set(material, tile);
    }
    ctx.drawImage(tiles.get(material), x, y, scale, scale);
  };
}

function drawArt(canvas, cells, width, height, scale, shaded = false) {
  canvas.width = width * scale;
  canvas.height = height * scale;
  const paint = blockPainter(canvas.getContext('2d'), scale, shaded);
  cells.forEach((block, index) => {
    if (block) paint(block, index % width * scale, Math.floor(index / width) * scale);
  });
}

function download(blob, name) {
  if (!blob) return;
  const link = document.createElement('a');
  link.download = name;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

const GUIDE_CELL = 24;
const SAMPLE = '/assets/images/apps/minecraft-fox.webp';

if (typeof module === 'object' && module.exports) {
  module.exports = { PALETTES, maxWidth, matchBlocks, stacksLabel, shoppingList, drawArt, coordStops };
} else {
  mountGenerator();
}

function mountGenerator() {
  Vue.createApp({
    data() {
      return {
        image: null, fileName: '', busy: false, dragging: false, error: '', request: 0,
        width: 48, sizes: [16, 32, 48, 64, 96, 128], palette: 'All', palettes: PALETTES,
        dither: false, skipEmpty: true, grid: false, shaded: true, coords: loadShowCoords(),
        tabs: { art: 'Pixel art', guide: 'Build guide', list: 'Block list', original: 'Original' },
        tab: 'art', highlight: null, sort: 'count', gathered: [], zoom: false, row: 1, column: 1,
        night: document.documentElement.dataset.scheme === 'dark'
      };
    },

    computed: {
      limit() { return this.image ? maxWidth(this.image) : 128; },
      height() { return Math.max(1, Math.round(this.width * this.image.height / this.image.width)); },
      sample() {
        const canvas = document.createElement('canvas');
        canvas.width = this.width;
        canvas.height = this.height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = this.image.width > this.width;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(this.image, 0, 0, this.width, this.height);
        return ctx.getImageData(0, 0, this.width, this.height).data;
      },
      transparent() { return this.sample.some((v, i) => i % 4 === 3 && v < 255); },
      plan() { return matchBlocks(this.sample, this.width, PALETTES[this.palette], this.dither, this.skipEmpty); },
      sortedBlocks() {
        const blocks = this.plan.blocks;
        return this.sort === 'count' ? blocks : [...blocks].sort((a, b) => a.name.localeCompare(b.name));
      },
      currentBlock() { return this.plan.cells[(this.row - 1) * this.width + this.column - 1]; },
      margin() { return this.coords ? 34 : 10; },
      cursor() {
        const x = this.width * GUIDE_CELL + 2 * this.margin;
        const y = this.height * GUIDE_CELL + 2 * this.margin;
        return {
          left: (this.margin + (this.column - 1) * GUIDE_CELL) / x * 100 + '%',
          top: (this.margin + (this.row - 1) * GUIDE_CELL) / y * 100 + '%',
          width: GUIDE_CELL / x * 100 + '%', height: GUIDE_CELL / y * 100 + '%'
        };
      }
    },

    watch: {
      highlight(num) {
        if (num === null) return;
        // When zoomed, pan to the first matching block on the lowest row.
        const block = this.plan.blocks[num - 1];
        for (let y = this.height - 1; y >= 0; y--) {
          for (let x = 0; x < this.width; x++) {
            if (this.plan.cells[y * this.width + x]?.name !== block.name) continue;
            this.column = x + 1;
            this.row = y + 1;
            this.reveal();
            return;
          }
        }
      },
      coords(value) {
        try { localStorage.setItem(COORD_KEY, value ? '1' : '0'); } catch {}
      },
      night(value) {
        const scheme = value ? 'dark' : 'light';
        document.documentElement.dataset.scheme = scheme;
        document.querySelector('meta[name="theme-color"]').content = value ? '#1e1611' : '#85acfc';
        try { localStorage.setItem('cf-scheme', scheme); } catch {}
      }
    },

    mounted() {
      document.addEventListener('paste', event => {
        if (this.$refs.help.open) return;
        const file = Array.from(event.clipboardData?.files || []).find(f => f.type.startsWith('image/'));
        if (file) {
          event.preventDefault();
          this.loadImage(file);
        }
      });
      // A different grid or palette changes the guide numbers and counts.
      Vue.watch(() => this.image && this.plan, plan => {
        if (!plan) return;
        this.gathered = [];
        this.highlight = null;
        this.row = this.height;
        this.column = 1;
        this.zoom = false;
      });
      Vue.watchPostEffect(() => {
        if (!this.image) return;
        if (this.tab === 'art') this.renderArt(this.$refs.art);
        if (this.tab === 'guide') this.renderGrid(this.$refs.guide);
      });
    },

    methods: {
      stacksLabel,
      choose(event) {
        const file = event.target.files[0];
        event.target.value = '';
        if (file) this.loadImage(file);
      },
      drop(event) {
        this.dragging = false;
        const file = event.dataTransfer.files[0];
        if (file) this.loadImage(file);
      },
      async loadImage(file) {
        const id = ++this.request;
        this.error = '';
        this.busy = true;
        let url;
        try {
          if (file && !/^image\/(png|jpe?g|webp)$/.test(file.type)) {
            throw new Error('Choose a PNG, JPG or WebP image.');
          }
          url = file ? URL.createObjectURL(file) : SAMPLE;
          const next = new Image();
          next.src = url;
          try {
            await next.decode();
          } catch {
            throw new Error('This image could not be opened. Try another PNG, JPG or WebP.');
          }
          if (id !== this.request) return;
          if (maxWidth(next) < 1) throw new Error('This image is too tall. Crop it to a shorter section first.');
          this.releaseImage();
          this.fileName = file ? file.name : 'Fox.webp';
          this.width = Math.min(this.width, maxWidth(next));
          this.image = next;
          this.tab = 'art';
          this.zoom = false;
          await this.$nextTick();
          this.$refs['tab-art'][0].focus({ preventScroll: true });
          if (this.$refs.bench.clientHeight > innerHeight) this.$refs.bench.scrollIntoView();
        } catch (error) {
          if (id === this.request) this.error = error.message;
        } finally {
          if (url && url !== this.image?.src && url !== SAMPLE) URL.revokeObjectURL(url);
          if (id === this.request) this.busy = false;
        }
      },
      releaseImage() {
        if (this.image?.src.startsWith('blob:')) URL.revokeObjectURL(this.image.src);
      },
      startOver() {
        ++this.request;
        this.releaseImage();
        this.image = null;
        this.error = '';
        this.busy = false;
        this.width = 48;
        this.palette = 'All';
        this.dither = false;
        this.skipEmpty = true;
        this.grid = false;
        this.shaded = true;
        this.sort = 'count';
        this.$nextTick(() => this.$refs.choose.focus());
      },
      setNumber(key, input, max) {
        const value = input.valueAsNumber;
        if (Number.isFinite(value)) this[key] = Math.min(max, Math.max(1, Math.round(value)));
        input.value = this[key];
        if (key !== 'width') this.reveal();
      },
      switchTab(tab) {
        this.tab = tab;
        if (tab === 'guide') this.reveal();
      },
      tabKey(event) {
        const tabs = Object.keys(this.tabs);
        const index = tabs.indexOf(this.tab);
        const i = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (i == null || event.altKey || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        const tab = tabs[(i + tabs.length) % tabs.length];
        this.switchTab(tab);
        this.$refs['tab-' + tab][0].focus();
      },
      spotlight(num) {
        this.highlight = num;
        this.switchTab('guide');
        this.$refs['tab-guide'][0].focus();
      },
      pickCell(event) {
        const box = this.$refs.guide.getBoundingClientRect();
        const x = (event.clientX - box.left) * this.$refs.guide.width / box.width;
        const y = (event.clientY - box.top) * this.$refs.guide.height / box.height;
        this.column = Math.max(1, Math.min(this.width, Math.floor((x - this.margin) / GUIDE_CELL) + 1));
        this.row = Math.max(1, Math.min(this.height, Math.floor((y - this.margin) / GUIDE_CELL) + 1));
      },
      moveCell(event) {
        const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (!delta) return;
        event.preventDefault();
        this.column = Math.max(1, Math.min(this.width, this.column + delta[0]));
        this.row = Math.max(1, Math.min(this.height, this.row + delta[1]));
        this.reveal();
      },
      reveal() {
        this.$nextTick(() => {
          if (this.tab === 'guide' && this.zoom) {
            const frame = this.$refs.frame;
            const cell = this.$refs.cursor;
            frame.scrollLeft = cell.offsetLeft - frame.clientWidth / 2;
            frame.scrollTop = cell.offsetTop - frame.clientHeight / 2;
          }
        });
      },
      renderArt(canvas) {
        if (this.grid) return this.renderGrid(canvas, { numbered: false });
        const scale = Math.min(32, Math.floor(1600 / Math.max(this.width, this.height)));
        drawArt(canvas, this.plan.cells, this.width, this.height, scale, this.shaded);
      },
      renderGrid(out, { legend = false, numbered = true } = {}) {
        const cellBlocks = this.plan.cells;
        const numByName = this.plan.numbers;
        const w = this.width;
        const h = this.height;
        const hl = numbered ? this.highlight : null;
        const CELL = GUIDE_CELL;
        // The coordinate gutter shrinks when the labels are hidden.
        const COORDS = !numbered || this.coords;
        const MARGIN = COORDS ? 34 : 10;
        const CHUNK = 16;
        const FIVE = 5;
        const gridW = w * CELL;
        const gridH = h * CELL;

        // Legend layout
        const legendCols = Math.max(1, Math.floor((MARGIN + gridW) / 250));
        const legendRows = Math.ceil(this.plan.blocks.length / legendCols);
        const legendHeight = legendRows * 26 + 40;

        out.width = Math.max(legend ? 290 : 0, 2 * MARGIN + gridW);
        out.height = MARGIN + gridH + (legend ? legendHeight : MARGIN);
        const ctx = out.getContext('2d');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, out.width, out.height);

        const paint = blockPainter(ctx, CELL, !numbered && this.shaded);
        // Cells + numbers. With a spotlight active, other blocks get washed
        // out and lose their numbers so the chosen block is easy to place.
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const numFont = 'bold 11px ui-monospace, Menlo, monospace';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const block = cellBlocks[y * w + x];
            if (!block) continue;
            const num = numByName.get(block.name);
            const active = hl === null || num === hl;
            const px = MARGIN + x * CELL;
            const py = MARGIN + y * CELL;
            paint(block, px, py);
            if (!numbered) continue;
            if (!active) {
              ctx.fillStyle = 'rgba(255,255,255,0.85)';
              ctx.fillRect(px, py, CELL, CELL);
              continue;
            }
            if (hl !== null) {
              ctx.strokeStyle = 'rgba(0,0,0,0.9)';
              ctx.lineWidth = 2;
              ctx.strokeRect(px + 1, py + 1, CELL - 2, CELL - 2);
            }
            ctx.fillStyle = block.textColor;
            ctx.font = numFont;
            ctx.fillText(String(num), px + CELL / 2, py + CELL / 2 + 0.5);
          }
        }

        // Grid lines
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= w; x++) {
          const px = Math.floor(MARGIN + x * CELL) + 0.5;
          ctx.moveTo(px, MARGIN);
          ctx.lineTo(px, MARGIN + gridH);
        }
        for (let y = 0; y <= h; y++) {
          const py = Math.floor(MARGIN + y * CELL) + 0.5;
          ctx.moveTo(MARGIN, py);
          ctx.lineTo(MARGIN + gridW, py);
        }
        ctx.stroke();

        // Every fifth line, so counting in fives down a row agrees with the
        // labels. Sits between the hairlines and the chunk lines in weight.
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = FIVE; x < w; x += FIVE) {
          const px = Math.floor(MARGIN + x * CELL) + 0.5;
          ctx.moveTo(px, MARGIN);
          ctx.lineTo(px, MARGIN + gridH);
        }
        for (let y = FIVE; y < h; y += FIVE) {
          const py = Math.floor(MARGIN + y * CELL) + 0.5;
          ctx.moveTo(MARGIN, py);
          ctx.lineTo(MARGIN + gridW, py);
        }
        ctx.stroke();

        // Chunk lines
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += CHUNK) {
          const px = Math.floor(MARGIN + x * CELL) + 0.5;
          ctx.moveTo(px, MARGIN);
          ctx.lineTo(px, MARGIN + gridH);
        }
        for (let y = 0; y <= h; y += CHUNK) {
          const py = Math.floor(MARGIN + y * CELL) + 0.5;
          ctx.moveTo(MARGIN, py);
          ctx.lineTo(MARGIN + gridW, py);
        }
        const rX = Math.floor(MARGIN + gridW) + 0.5;
        ctx.moveTo(rX, MARGIN);
        ctx.lineTo(rX, MARGIN + gridH);
        const bY = Math.floor(MARGIN + gridH) + 0.5;
        ctx.moveTo(MARGIN, bY);
        ctx.lineTo(MARGIN + gridW, bY);
        ctx.stroke();

        // Coordinates. One-indexed and centred on the cell rather than on the
        // gridline, because the number names the block you are placing, not the
        // seam between two of them. They live in the gutter, so nothing is drawn
        // over the art and the blocks do not move.
        if (COORDS) {
          ctx.fillStyle = '#1f2937';
          ctx.font = "20px 'VT323', ui-monospace, Menlo, monospace";
          ctx.textBaseline = 'middle';

          ctx.textAlign = 'center';
          for (const x of coordStops(w)) {
            ctx.fillText(String(x), MARGIN + (x - 1) * CELL + CELL / 2, MARGIN / 2);
          }

          ctx.textAlign = 'right';
          for (const y of coordStops(h)) {
            ctx.fillText(String(y), MARGIN - 6, MARGIN + (y - 1) * CELL + CELL / 2);
          }
        }

        if (!legend) return;
        // Legend
        let ly = MARGIN + gridH + 28;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#111111';
        ctx.font = 'bold 14px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('Block key', MARGIN, ly - 8);
        ly += 10;
        const colWidth = Math.floor((out.width - MARGIN) / legendCols);
        this.plan.blocks.forEach((nb, i) => {
          const col = i % legendCols;
          const row = Math.floor(i / legendCols);
          const lx = MARGIN + col * colWidth;
          const yy = ly + row * 26;
          ctx.fillStyle = nb.hex;
          ctx.fillRect(lx, yy - 9, 20, 18);
          ctx.strokeStyle = '#1a1a1a';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(lx + 0.75, yy - 8.25, 18.5, 16.5);
          ctx.fillStyle = nb.textColor;
          ctx.font = 'bold 10px ui-monospace, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(String(nb.num), lx + 10, yy + 0.5);
          const isSpotlit = hl !== null && nb.num === hl;
          ctx.fillStyle = isSpotlit ? '#111111' : (hl !== null ? '#999999' : '#333333');
          ctx.font = (isSpotlit ? 'bold ' : '') + '12px ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText((isSpotlit ? '▶ ' : '') + nb.name + '  (' + nb.count.toLocaleString() + ')', lx + 26, yy, colWidth - 32);
        });
      },

      save(kind) {
        if (kind === 'list') {
          const text = shoppingList(this.plan, this.width, this.height);
          download(new Blob([text], { type: 'text/plain' }), 'minecraft-block-list.txt');
          return;
        }
        const canvas = document.createElement('canvas');
        const guide = kind === 'guide';
        const suffix = this.highlight === null ? '' : '-block-' + this.highlight;
        if (guide) this.renderGrid(canvas, { legend: true });
        else this.renderArt(canvas);
        canvas.toBlob(blob => {
          if (blob) download(blob, guide ? 'minecraft-build-guide' + suffix + '.png' : 'minecraft-pixel-art.png');
          else this.error = 'Could not save this image. Try a smaller width.';
        });
      }
    }
  }).mount('#app');
}
