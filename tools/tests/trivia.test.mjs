import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { buildTrivia } from '../build-trivia.mjs';

test('each trivia pack can serve a full round with four distinct answers per question', t => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coffee-trivia-'));
	t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
	const { count } = buildTrivia(new URL('../../src/assets/js/trivia_options.json', import.meta.url), dir);
	assert.ok(count > 1);
	for (let i = 0; i < count; i++) {
		const pack = JSON.parse(fs.readFileSync(path.join(dir, i + '.json')));
		assert.ok(pack.length >= 10);
		assert.ok(pack.every(q => q.question && q.answer && q.options.includes(q.answer) &&
			q.options.length === 4 && new Set(q.options).size === 4));
	}
});

test('trivia waits for Next and leaves feedback reading time out of the score', () => {
	let component;
	let now = 10000;
	vm.runInNewContext(fs.readFileSync(new URL('../../src/assets/js/pages/trivia.js', import.meta.url), 'utf8'), {
		Vue: { createApp: options => ({ mount() { component = options; } }) },
		Date: { now: () => now },
		document: { querySelector: () => ({ dataset: {} }) }
	});
	const card = { options: ['a', 'b', 'c', 'd'], answer: 'a' };
	const game = {
		...component.data(), ...component.methods,
		cards: [card, card], startTime: 1000,
		saveState() {}, $nextTick() {}
	};
	for (const [key, get] of Object.entries(component.computed)) Object.defineProperty(game, key, { get });
	game.nextQuestion();
	assert.equal(game.currentCardIndex, 0);
	game.selectOption(0);
	game.selectOption(1);
	assert.equal(game.currentCardIndex, 0);
	assert.equal(game.correctCount, 1);
	now += 60000;
	game.nextQuestion();
	assert.equal(game.currentCardIndex, 1);
	now += 1000;
	game.selectOption(0);
	now += 30000;
	game.nextQuestion();
	assert.equal(game.quizFinished, true);
	assert.equal(game.totalTime, 10);
	assert.equal(game.correctCount, 2);
});
