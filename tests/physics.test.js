const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadPhysics() {
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'physics.js'), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(code, context);
  return context.window.BeamPhysics;
}

const SAMPLE_CFG = {
  beamGravity: 260,
  beamMaxAngle: 0.42,
  plasterInterval: 0,
  steamInterval: 0,
  pendulumEnabled: false,
  orbInterval: 0
};

test('crystal starts centered inside Golden Harmony Zone', () => {
  const BeamPhysics = loadPhysics();
  const phys = new BeamPhysics(SAMPLE_CFG);
  assert.equal(phys.crystalX, 0);
  assert.equal(phys.inHarmonyZone, true);
  assert.equal(phys.health, 100);
});

test('beam angle clamps to configured beamMaxAngle', () => {
  const BeamPhysics = loadPhysics();
  const phys = new BeamPhysics(SAMPLE_CFG);
  for (let i = 0; i < 60; i++) {
    phys.update(0.05, 1, 100, 300, 400);
  }
  assert.ok(phys.angle <= SAMPLE_CFG.beamMaxAngle);
  assert.ok(phys.angle > 0);
});

test('crystal falling past beam edge triggers fellOff event', () => {
  const BeamPhysics = loadPhysics();
  const phys = new BeamPhysics(SAMPLE_CFG);
  phys.crystalX = phys.beamHalfWidth;
  const events = phys.update(0.016, 0, 100, 300, 400);
  assert.equal(events.fellOff, true);
});
