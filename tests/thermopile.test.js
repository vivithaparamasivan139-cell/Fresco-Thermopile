const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadThermopile() {
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'thermopile.js'), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(code, context);
  return context.window.ThermopileNetwork;
}

const SAMPLE_LEVEL = {
  cols: 3,
  rows: 1,
  doorTargetHeat: 100,
  heatFlowRate: 25,
  emberCoolRate: 2,
  calcifyInterval: 0,
  layout: [['E', 'S', 'D']],
  initialRotations: [[0, 0, 0]]
};

test('rotating straight conduit connects ember to door', () => {
  const ThermopileNetwork = loadThermopile();
  const net = new ThermopileNetwork(SAMPLE_LEVEL);

  // Initially rot 0 is N-S, so door is not energized
  assert.equal(net.doors[0].energized, false);

  const res = net.interactTile(0, 1);
  assert.equal(res.action, 'rotate');
  assert.equal(net.grid[0][1].rot, 1);
  assert.equal(net.doors[0].energized, true);
});

test('chipped crust must be cleared before rotating tile', () => {
  const ThermopileNetwork = loadThermopile();
  const net = new ThermopileNetwork(SAMPLE_LEVEL);
  net.grid[0][1].crust = 2;

  const first = net.interactTile(0, 1);
  assert.equal(first.action, 'chip');
  assert.equal(net.grid[0][1].crust, 1);
  assert.equal(net.grid[0][1].rot, 0);

  const second = net.interactTile(0, 1);
  assert.equal(second.action, 'chip');
  assert.equal(net.grid[0][1].crust, 0);

  const third = net.interactTile(0, 1);
  assert.equal(third.action, 'rotate');
  assert.equal(net.grid[0][1].rot, 1);
});

test('rekindling an ember restores heat up to 100', () => {
  const ThermopileNetwork = loadThermopile();
  const net = new ThermopileNetwork(SAMPLE_LEVEL);
  net.embers[0].heatLevel = 50;

  const res = net.interactTile(0, 0);
  assert.equal(res.action, 'rekindle');
  assert.equal(net.embers[0].heatLevel, 78);
  assert.equal(res.gained, 28);
});
