// Keep the reason for the block visible. Only the small encouragement changes.
const prompts = [
	'Pick one thing you can finish in five minutes. Start there.',
	'Take a breath, drop your shoulders and go back to the last thing you were working on.',
	'Jot down what you wanted to look up. It can wait until your next break.',
	'Close one extra tab. Give the one you need a little room.',
	'Write the next sentence, even if you change it later.',
	'Take a sip of water and choose one small task to come back to.'
];
document.getElementById('blockMessage').textContent = prompts[Math.floor(Math.random() * prompts.length)];
