import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// The browser only needs one small pack for today's ten questions.
export function buildTrivia(source, output) {
	const bank = readFileSync(source);
	const version = createHash('sha256').update(bank).digest('hex').slice(0, 10);
	const { questions } = JSON.parse(bank);
	const packs = Array.from({ length: 256 }, () => []);
	let index = 0;
	for (const q of questions) {
		if (!q.question || !q.answer || q.options?.length !== 4 ||
			!q.options.includes(q.answer) || new Set(q.options).size !== 4) continue;
		packs[index++ % packs.length].push(q);
	}
	mkdirSync(output, { recursive: true });
	packs.forEach((pack, id) => {
		if (pack.length < 10) throw new Error('Too few questions for the daily quiz');
		writeFileSync(`${output}/${id}.json`, JSON.stringify(pack));
	});
	return { version, count: packs.length };
}
