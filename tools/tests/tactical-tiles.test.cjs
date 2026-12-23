const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercise the same board, power and peer handlers that the Vue page binds.
// No browser, network, saved scores or real timers are needed.
const script = fs.readFileSync(path.join(__dirname, '../../src/assets/js/pages/tactical-tiles.js'), 'utf8');
function round(overrides = {}) {
    let options;
    const context = {
        Vue: { createApp: config => ({ config: {}, mount() { options = config; } }), markRaw: obj => obj },
        URL,
        window: { addEventListener() {}, location: 'https://www.coffeeandfun.com/tactical-tiles/', history: { replaceState() {} } },
        navigator: {},
        document: { addEventListener() {}, getElementById() { return null; } },
        setTimeout() {}, clearTimeout() {},
        ...overrides,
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
    assert.equal(game.strikePath, 'M278 22L22 278');
    game.resetGame();
    assert.equal(game.score.X, 1);
    assert.equal(game.cells.filter(Boolean).length, 0);
    assert.equal(game.playerPowerUps.X.length, 3);
});

test('the winning line stays centered in each direction, including expanded rows', () => {
    const game = round();
    for (const [combo, line] of [
        [[0, 5, 10], 'M22 22L278 278'],
        [[7, 11, 15], 'M350 122L350 378'],
        [[13, 14, 15], 'M122 350L378 350'],
        [[12, 17, 22], 'M22 322L278 578'],
    ]) {
        game.winningCombo = combo;
        assert.equal(game.strikePath, line);
    }
    // HTML lowercases :viewBox without the Vue .camel modifier, breaking scaling on phones.
    const page = fs.readFileSync(path.join(__dirname, '../../src/pages/tactical-tiles.liquid'), 'utf8');
    assert.match(page, /class="tt-strike" :view-box\.camel="'0 0 400 ' \+ gridRows\*100"/);
});

test('the CPU difficulty can change mid-round without clearing the board or skipping its turn', () => {
    const game = round();
    game.setGameMode('ai');
    game.playSquare(0);
    game.setAIDifficulty('hard');
    assert.equal(game.aiDifficulty, 'hard');
    assert.equal(game.movePrompt, 'Thinking…');
    game.playSquare(1);
    assert.equal(game.cells[1], null);
    game.makeAIRegularMove();
    assert.equal(game.cells[0], 'X');
    assert.equal(game.cells.filter(piece => piece === 'O').length, 1);
    assert.equal(game.movePrompt, 'Your turn');
});

test('Swap explains its lock, leads to the next target and keeps a shield with the piece', () => {
    const game = round();
    game.playerPowerUps.X = ['shield', 'swap', 'teleport'];
    game.choosePower('swap');
    assert.match(game.powerTip, /two pieces/);
    game.playSquare(0);
    game.playSquare(5);
    game.choosePower('shield');
    game.playSquare(0);
    game.choosePower('swap');
    assert.equal(game.focusedCellIndex, 0);
    game.playSquare(0);
    assert.equal(game.focusedCellIndex, 5);
    assert.match(game.movePrompt, /second piece/);
    game.playSquare(5);
    assert.equal(game.cells[0], 'O');
    assert.equal(game.shieldedSquares[5], true);
    assert.equal(game.powerSpent('swap'), true);
    game.choosePower('teleport');
    game.playSquare(5);
    game.playSquare(14);
    assert.equal(game.cells[14], 'X');
    assert.equal(game.shieldedSquares[14], true);
    assert.equal(game.cells[5], null);
});

test('a shield absorbs one removal and explains why the piece stayed', () => {
    const game = round();
    game.playerPowerUps.X = ['shield'];
    game.playerPowerUps.O = ['remove'];
    game.playSquare(1);
    game.playSquare(2);
    game.choosePower('shield');
    game.playSquare(1);
    game.playSquare(4);
    game.choosePower('remove');
    game.playSquare(1);
    assert.match(game.powerTip, /blocked/);
    assert.equal(game.shieldedSquares[1], false);
    assert.equal(game.cells[1], 'X');
    assert.equal(game.powerSpent('remove'), true);
});

test('keyboard travel includes new rows, and undo returns play to the last mover', () => {
    const game = round();
    const focus = [];
    game.focusCell = index => focus.push(index);
    game.expandGrid();
    assert.equal(game.cells.length, 20);
    for (const key of ['ArrowRight', 'ArrowDown', 'End', 'ArrowDown', 'ArrowLeft', 'Home']) {
        game.handleKeyDown({ key, preventDefault() {} });
    }
    assert.deepEqual(focus, [1, 5, 19, 18, 0]);
    game.playSquare(19);
    game.undoMove();
    assert.equal(game.cells[19], null);
    assert.equal(game.currentPlayer, 'X');
    assert.ok(game.usedRandomPowerUps.O.includes('undo'));
});

test('a guest can paste a link or a code, and cannot move while joining', () => {
    for (const invite of ['abc-12', 'https://www.coffeeandfun.com/tactical-tiles/?gameId=abc-12']) {
        const dialog = { showModal() { this.open = true; }, close() { this.open = false; } };
        const connection = { on(event, callback) { this[event + 'Handler'] = callback; } };
        class Peer {
            on(event, callback) { this[event] = callback; }
            connect(id) { assert.equal(id, 'abc-12'); return connection; }
        }
        const game = round({ Peer, document: {
            addEventListener() {}, getElementById: id => id === 'multiplayer-modal' ? dialog : null,
        } });
        game.peerIdToConnect = 'invalid code';
        game.connectToPeer();
        assert.equal(game.peer, null);
        assert.match(game.gameNotice, /invite link/);
        game.peerIdToConnect = invite;
        game.connectToPeer();
        game.peer.open();
        assert.equal(game.isMyTurn, false);
        assert.equal(game.conn, null);
        connection.open = true;
        connection.openHandler();
        assert.equal(game.conn, connection);
        assert.equal(game.connecting, false);
        assert.equal(game.movePrompt, 'Friend’s turn');
        assert.equal(dialog.open, false);
    }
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
