const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercise the same board, power and peer handlers that the Vue page binds.
// No browser, network, saved scores or real timers are needed.
const script = fs.readFileSync(path.join(__dirname, '../../src/assets/js/pages/tactical-tiles.js'), 'utf8');
function round() {
    let options;
    const context = {
        Vue: { createApp: config => ({ mount() { options = config; } }) },
        window: { addEventListener() {} },
        navigator: {},
        document: { addEventListener() {}, getElementById() { return null; } },
        setTimeout() {}, clearTimeout() {},
    };
    vm.runInNewContext(script + '\ninitializeApp();', context);
    const game = { ...options.data(), $nextTick() {} };
    for (const [name, method] of Object.entries(options.methods)) game[name] = method.bind(game);
    for (const [name, get] of Object.entries(options.computed)) {
        Object.defineProperty(game, name, { get });
    }
    game.resetGame(false);
    return game;
}

test('a diagonal wins, prevents further moves and keeps its score on replay', () => {
    const game = round();
    for (const i of [2, 3, 5, 7, 8, 10]) game.playSquare(i);
    assert.equal(game.winner, 'X');
    assert.equal(game.cells[10], null);
    assert.deepEqual([...game.winningCombo], [2, 5, 8]);
    game.resetGame();
    assert.equal(game.score.X, 1);
    assert.equal(game.cells.filter(Boolean).length, 0);
    assert.equal(game.playerPowerUps.X.length, 3);
});

test('a cancelled slide spends nothing, then a legal move carries its shield', () => {
    const game = round();
    game.playerPowerUps.X = ['slide', 'shield', 'expand'];
    game.playSquare(0);
    game.playSquare(5);
    game.choosePower('slide');
    game.playSquare(0);
    assert.equal(game.squareAvailable(5), false);
    assert.equal(game.squareAvailable(12), false);
    game.cancelPower();
    assert.equal(game.powerSpent('slide'), false);
    game.choosePower('shield');
    game.playSquare(0);
    game.choosePower('slide');
    game.playSquare(0);
    game.playSquare(1);
    assert.equal(game.shieldedSquares[0], false);
    assert.equal(game.shieldedSquares[1], true);
    assert.equal(game.cells[1], 'X');
    assert.equal(game.activePower, null);
    assert.equal(game.powerSpent('slide'), true);
    assert.equal(game.currentPlayer, 'X');
});

test('practice does not change the actual board or scores', () => {
    const game = round();
    game.lesson = ['X', 'O', null, null, 'X', null, 'O', null, null];
    game.tryLesson(2);
    assert.equal(game.lessonWon, false);
    game.tryLesson(8);
    assert.equal(game.lessonWon, true);
    assert.equal(game.cells.filter(Boolean).length, 0);
    assert.equal(game.score.X, 0);
});

test('a guest receives the host’s deal, moves and fresh powers after a replay', () => {
    const host = round(), guest = round();
    const handlers = [{}, {}];
    [host, guest].forEach((game, i) => {
        game.isHost = i === 0;
        game.gameMode = 'multiplayer';
        game.conn = {
            open: true,
            on(event, callback) { handlers[i][event] = callback; },
            send(message) { handlers[1-i].data(structuredClone(message)); },
        };
        game.setupConnection();
    });
    host.themeIndex = 2;
    host.sendGameSync();
    assert.equal(guest.themeIndex, 2);
    const sameDeal = () => assert.deepEqual([...guest.playerPowerUps.X, ...guest.playerPowerUps.O],
        [...host.playerPowerUps.X, ...host.playerPowerUps.O]);
    sameDeal();
    guest.playSquare(4);
    assert.equal(guest.cells[4], null);
    for (const [i, cell] of [0, 4, 1, 5, 2].entries()) (i % 2 ? guest : host).playSquare(cell);
    assert.equal(guest.winner, 'X');
    assert.equal(guest.score.X, 1);
    guest.resetGame();
    sameDeal();
    assert.equal(host.winner, null);
    assert.equal(host.score.X, 1);
});
