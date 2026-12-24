const test = require('node:test');
const assert = require('node:assert/strict');
const { createCanvas } = require('canvas');
const {
  PALETTES, maxWidth, matchBlocks, shoppingList, stacksLabel, drawArt, coordStops
} = require('../../src/assets/js/pages/minecraft-pixel-art.js');

const red = [142, 33, 33, 255];
const blue = [45, 47, 143, 255];
const clear = [255, 255, 255, 0];

test('full palette and material filters map an exact color to its block', () => {
  assert.equal(PALETTES.All.length, 94);
  for (const [name, palette] of Object.entries(PALETTES)) {
    assert.equal(palette.length, { All: 94, Concrete: 16, Wool: 16, Terracotta: 17 }[name]);
    for (const block of palette) {
      if (name !== 'All') assert.ok(block.name.endsWith(name));
      const { blocks } = matchBlocks([...block.rgb, 255], 1, palette);
      assert.equal(blocks[0].name, block.name);
    }
  }
});

test('one-based guide numbers match the shopping list, counts and stacks', () => {
  const pixels = [blue, ...Array(65).fill(red), clear, blue].flat();
  const plan = matchBlocks(pixels, 17, PALETTES.All);
  assert.equal(plan.total, 67);
  assert.equal(plan.numbers.get(plan.cells[0].name), 2);
  assert.equal(plan.numbers.get(plan.cells[1].name), 1);
  const list = shoppingList(plan, 17, 4);
  assert.match(list, /Grid: 17 x 4 \(67 blocks\)/);
  assert.match(list, /# 1 +Red Concrete +65 blocks +\(1 × 64 \+ 1\)/);
  assert.match(list, /# 2 +Blue Concrete +2 blocks/);
  assert.deepEqual([1, 63, 64, 128, 148].map(stacksLabel), ['1', '63', '1 × 64', '2 × 64', '2 × 64 + 20']);
});

test('transparent cells are empty in the plan and PNG, with optional white fill', () => {
  const input = [...clear, ...red, 0, 0, 0, 127, 0, 0, 0, 128];
  const { cells, total } = matchBlocks(input, 2, PALETTES.Concrete);
  assert.equal(total, 2);
  assert.equal(cells[0], null);
  assert.equal(cells[2], null);
  const out = createCanvas(1, 1);
  drawArt(out, cells, 2, 2, 12);
  const ctx = out.getContext('2d');
  assert.equal(ctx.getImageData(6, 6, 1, 1).data[3], 0);
  assert.deepEqual([...ctx.getImageData(12, 0, 1, 1).data], red);
  const filled = matchBlocks(input, 2, PALETTES.Concrete, false, false);
  assert.equal(filled.total, 4);
  assert.equal(filled.cells[0].name, 'White Concrete');
  assert.deepEqual(matchBlocks(clear, 1, PALETTES.All).blocks, []);
});

test('dithering blends colors without changing counts, source data or empty cells', () => {
  const palette = [PALETTES.Concrete[0], PALETTES.Concrete[15]];
  const pixels = new Uint8ClampedArray([...Array(15).fill([110, 110, 110, 255]), clear].flat());
  const original = pixels.slice();
  const flat = matchBlocks(pixels, 4, palette);
  const mixed = matchBlocks(pixels, 4, palette, true);
  assert.equal(flat.blocks.length, 1);
  assert.equal(mixed.blocks.length, 2);
  assert.equal(mixed.cells[15], null);
  assert.equal(mixed.blocks.reduce((sum, b) => sum + b.count, 0), 15);
  assert.deepEqual(pixels, original);
});

test('tall portraits fit a bounded guide and small maps label every coordinate', () => {
  assert.equal(maxWidth({ width: 1600, height: 900 }), 128);
  assert.equal(maxWidth({ width: 900, height: 1600 }), 90);
  assert.equal(maxWidth({ width: 1, height: 161 }), 0);
  assert.deepEqual(coordStops(4), [1, 2, 3, 4]);
  assert.deepEqual(coordStops(21), [1, 5, 10, 15, 20, 21]);
});
