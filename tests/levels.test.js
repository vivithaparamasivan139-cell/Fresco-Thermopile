const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadLevels() {
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'levels.js'), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(code, context);
  return context.window.FRESCO_LEVELS;
}

test('FRESCO_LEVELS defines 5 sequential levels', () => {
  const levels = loadLevels();
  assert.ok(Array.isArray(levels));
  assert.equal(levels.length, 5);
  levels.forEach((lvl, idx) => {
    assert.equal(lvl.id, idx + 1);
    assert.ok(lvl.name.length > 0);
  });
});

test('every level layout and initialRotations match rows and cols', () => {
  const levels = loadLevels();
  const validTypes = new Set(['E', 'D', 'S', 'C', 'T', 'X', '.']);

  for (const lvl of levels) {
    assert.equal(lvl.layout.length, lvl.rows, `level ${lvl.id} rows mismatch`);
    assert.equal(lvl.initialRotations.length, lvl.rows, `level ${lvl.id} rot rows mismatch`);

    let embers = 0;
    let doors = 0;

    for (let r = 0; r < lvl.rows; r++) {
      assert.equal(lvl.layout[r].length, lvl.cols, `level ${lvl.id} row ${r} cols mismatch`);
      assert.equal(lvl.initialRotations[r].length, lvl.cols, `level ${lvl.id} rot row ${r} cols mismatch`);

      for (let c = 0; c < lvl.cols; c++) {
        const tile = lvl.layout[r][c];
        assert.ok(validTypes.has(tile), `invalid tile ${tile} in level ${lvl.id}`);
        if (tile === 'E') embers++;
        if (tile === 'D') doors++;
      }
    }

    assert.ok(embers >= 1, `level ${lvl.id} must have at least one ember`);
    assert.ok(doors >= 1, `level ${lvl.id} must have at least one door`);
    assert.ok(lvl.limeDuration > 0);
    assert.ok(lvl.doorTargetHeat > 0);
  }
});
