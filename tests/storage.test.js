const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'storage.js'), 'utf8');
  const context = { window: { localStorage } };
  vm.runInNewContext(code, context);
  return context.window.FrescoStorage;
}

test('recordLevelWin unlocks next level and keeps best stars/scores', () => {
  const storage = loadStorage();
  storage.recordLevelWin(1, 5, 2, 1200);
  assert.equal(storage.data.unlockedLevel, 2);
  assert.equal(storage.getTotalStars(), 2);
  assert.equal(storage.getTotalCampaignScore(), 1200);

  // Lower score/stars should not overwrite higher previous records
  storage.recordLevelWin(1, 5, 1, 900);
  assert.equal(storage.data.stars[1], 2);
  assert.equal(storage.data.bestScores[1], 1200);
});

test('resetProgress clears stars and scores while preserving settings', () => {
  const storage = loadStorage();
  storage.updateSettings({ sfx: false, volume: 40 });
  storage.recordLevelWin(1, 5, 3, 2500);
  storage.resetProgress();

  assert.equal(storage.data.unlockedLevel, 1);
  assert.equal(storage.getTotalStars(), 0);
  assert.equal(storage.getTotalCampaignScore(), 0);
  assert.equal(storage.data.settings.sfx, false);
  assert.equal(storage.data.settings.volume, 40);
});
