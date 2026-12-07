/**
 * Main game controller for G0923: Fresco Thermophile.
 */
(function (global) {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const screens = {
    menu: document.getElementById('screenMainMenu'),
    levels: document.getElementById('screenLevelSelect'),
    guide: document.getElementById('screenHowToPlay'),
    settings: document.getElementById('screenSettings'),
    pause: document.getElementById('screenPause'),
    complete: document.getElementById('screenLevelComplete'),
    gameover: document.getElementById('screenGameOver'),
    victory: document.getElementById('screenVictory')
  };

  const hud = document.getElementById('hud');
  const touchControls = document.getElementById('touchControls');
  const hudLevelTitle = document.getElementById('hudLevelTitle');
  const hudDoorsCount = document.getElementById('hudDoorsCount');
  const hudHealthBar = document.getElementById('hudHealthBar');
  const hudLimeBar = document.getElementById('hudLimeBar');
  const hudScore = document.getElementById('hudScore');
  const hudCombo = document.getElementById('hudCombo');
  const hudHint = document.getElementById('hudHint');

  const renderer = new global.GameRenderer();
  const levels = global.FRESCO_LEVELS;
  const storage = global.FrescoStorage;
  const audio = global.FrescoAudio;

  let width = 0;
  let height = 0;
  let dpr = 1;

  let state = {
    mode: 'menu', // menu | playing | paused | complete | gameover | victory
    returnFromSettings: 'menu',
    currentLevelIdx: 0,
    network: null,
    physics: null,
    limeElapsed: 0,
    limeProgress: 0,
    score: 0,
    time: 0,
    keys: { left: false, right: false },
    touch: { left: false, right: false },
    lastFrame: 0
  };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.remove('active'));
    if (name && screens[name]) {
      screens[name].classList.add('active');
    }
    hud.classList.toggle('hidden', name !== null);
  }

  function syncSettingsUI() {
    const s = storage.data.settings;
    document.getElementById('optSfx').checked = s.sfx;
    document.getElementById('optVolume').value = s.volume;
    document.getElementById('optSensitivity').value = s.sensitivity;
    document.getElementById('optTouchPads').checked = s.touchPads;
    audio.configure(s.sfx, s.volume);
    touchControls.classList.toggle('hidden', !s.touchPads);
  }

  function refreshMenuStats() {
    const unlocked = Math.min(levels.length, storage.data.unlockedLevel);
    document.getElementById('menuUnlockedText').textContent = `${unlocked} / ${levels.length} Levels`;
    document.getElementById('menuStarsText').textContent = `${storage.getTotalStars()} / ${levels.length * 3} ★`;
    document.getElementById('btnPlayContinue').textContent =
      unlocked > 1 ? `Continue (Level ${unlocked})` : 'Play Level 1';
  }

  function renderLevelGrid() {
    const grid = document.getElementById('levelGrid');
    grid.innerHTML = '';

    levels.forEach((lvl, idx) => {
      const unlocked = lvl.id <= storage.data.unlockedLevel;
      const stars = storage.data.stars[lvl.id] || 0;
      const best = storage.data.bestScores[lvl.id] || 0;

      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div>
          <div class="level-top">
            <span>LEVEL ${lvl.id}</span>
            <span>${unlocked ? 'UNLOCKED' : '🔒 LOCKED'}</span>
          </div>
          <div class="level-name">${lvl.name}</div>
          <div class="level-desc">${lvl.description}</div>
        </div>
        <div class="level-footer">
          <span class="stars-text">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
          <span>Best: ${best}</span>
        </div>
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          audio.ensureContext();
          startLevel(idx);
        });
      }
      grid.appendChild(card);
    });
  }

  function startLevel(idx) {
    const cfg = levels[idx];
    if (!cfg) return;

    state.currentLevelIdx = idx;
    state.network = new global.ThermopileNetwork(cfg);
    state.physics = new global.BeamPhysics(cfg);
    state.limeElapsed = 0;
    state.limeProgress = 0;
    state.score = 0;
    state.time = 0;
    state.keys.left = false;
    state.keys.right = false;
    state.touch.left = false;
    state.touch.right = false;
    state.mode = 'playing';

    hudLevelTitle.textContent = `LVL ${cfg.id}: ${cfg.name}`;
    hudHint.textContent = cfg.hint;
    hudHint.classList.remove('hidden');

    showScreen(null);
    updateHUD(0, cfg.doorsCount || state.network.doors.length);
  }

  function updateHUD(poweredCount, totalDoors) {
    hudDoorsCount.textContent = `Doors: ${poweredCount}/${totalDoors}`;
    hudHealthBar.style.width = `${Math.max(0, Math.round(state.physics.health))}%`;
    hudLimeBar.style.width = `${Math.min(100, Math.round(state.limeProgress * 100))}%`;
    hudScore.textContent = Math.floor(state.score);
    hudCombo.classList.toggle('hidden', !state.physics.inHarmonyZone);
  }

  function handleCanvasTap(clientX, clientY) {
    if (state.mode !== 'playing' || !state.network) return;
    audio.ensureContext();

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const layout = renderer.getLayout(width, height, state.network.cols, state.network.rows);
    const col = Math.floor((x - layout.gridX) / layout.tileSize);
    const row = Math.floor((y - layout.gridY) / layout.tileSize);

    if (row >= 0 && row < state.network.rows && col >= 0 && col < state.network.cols) {
      const res = state.network.interactTile(row, col);
      if (res.action === 'rotate') {
        audio.rotateTile();
        state.physics.applyRecoil(0.09);
      } else if (res.action === 'chip') {
        audio.chipLime();
        state.score += 15;
      } else if (res.action === 'rekindle') {
        audio.rekindleEmber();
        state.score += Math.round(res.gained * 1.5);
      }
    }
  }

  function completeLevel() {
    const cfg = levels[state.currentLevelIdx];
    const baseScore = Math.floor(state.score);
    const healthBonus = Math.round(state.physics.health * 5);
    const timeRemainingRatio = Math.max(0, 1 - state.limeProgress);
    const timeBonus = Math.round(timeRemainingRatio * 600);
    const totalScore = baseScore + healthBonus + timeBonus;

    let stars = 1;
    if (state.physics.health >= 65 && timeRemainingRatio >= 0.25) stars = 2;
    if (state.physics.health >= 85 && timeRemainingRatio >= 0.42) stars = 3;

    storage.recordLevelWin(cfg.id, levels.length, stars, totalScore);
    audio.levelWin();

    if (cfg.id === levels.length) {
      state.mode = 'victory';
      document.getElementById('victoryStars').textContent = `${storage.getTotalStars()} / ${levels.length * 3} ★`;
      document.getElementById('vicStageScore').textContent = totalScore;
      document.getElementById('vicTotalScore').textContent = storage.getTotalCampaignScore();
      showScreen('victory');
    } else {
      state.mode = 'complete';
      document.getElementById('completeTitle').textContent = `${cfg.name} Powered!`;
      document.getElementById('completeStars').textContent = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`;
      document.getElementById('bdBaseScore').textContent = baseScore;
      document.getElementById('bdHealthBonus').textContent = `+${healthBonus}`;
      document.getElementById('bdTimeBonus').textContent = `+${timeBonus}`;
      document.getElementById('bdTotalScore').textContent = totalScore;
      showScreen('complete');
    }
  }

  function triggerGameOver(reason) {
    state.mode = 'gameover';
    audio.gameOver();
    const powered = state.network.doors.filter((d) => d.powered).length;
    document.getElementById('gameOverReason').textContent = reason;
    document.getElementById('goDoors').textContent = `${powered} / ${state.network.doors.length}`;
    document.getElementById('goScore').textContent = Math.floor(state.score);
    showScreen('gameover');
  }

  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - state.lastFrame) / 1000 || 0.016));
    state.lastFrame = ts;

    if (state.mode === 'playing' && state.network && state.physics) {
      const cfg = levels[state.currentLevelIdx];
      state.time += dt;

      // Hide tutorial hint after 11s on later levels, keep longer on L1
      if (state.time > (cfg.id === 1 ? 16 : 9)) {
        hudHint.classList.add('hidden');
      }

      // Lime plaster cure timer
      state.limeElapsed += dt;
      state.limeProgress = Math.min(1, state.limeElapsed / cfg.limeDuration);

      const layout = renderer.getLayout(width, height, state.network.cols, state.network.rows);
      const inputDir = (state.keys.right || state.touch.right ? 1 : 0) - (state.keys.left || state.touch.left ? 1 : 0);

      const physEvents = state.physics.update(
        dt,
        inputDir,
        storage.data.settings.sensitivity,
        layout.beamCenterX,
        layout.beamCenterY
      );

      if (physEvents.hitDamage > 0) {
        audio.crystalHit();
      }
      if (physEvents.collectedOrb) {
        audio.collectOrb();
        state.score += 75;
        state.limeElapsed = Math.max(0, state.limeElapsed - 3.5);
        state.network.boostAllEmbers(16);
      }

      const harmonyMult = state.physics.inHarmonyZone ? 1.55 : 1.0;
      const netEvents = state.network.update(dt, harmonyMult);

      if (netEvents.newlyPoweredDoors > 0) {
        audio.doorPowered();
        state.score += 200 * netEvents.newlyPoweredDoors;
      }

      state.score += netEvents.heatTransferred * (state.physics.inHarmonyZone ? 2.2 : 1.2);
      updateHUD(netEvents.poweredCount, netEvents.totalDoors);

      if (physEvents.fellOff) {
        triggerGameOver('The fragile crystal slid off the tilting scaffold beam!');
      } else if (physEvents.shattered) {
        triggerGameOver('The fragile crystal shattered from impact damage!');
      } else if (state.limeProgress >= 1) {
        triggerGameOver('Drying lime plaster hardened and overwhelmed the stage!');
      } else if (netEvents.allDoorsPowered) {
        completeLevel();
      }
    }

    // Render scene
    if (state.network && state.physics) {
      renderer.render(ctx, width, height, state);
    } else {
      renderer.drawDomeBackground(ctx, width, height, 0);
    }

    requestAnimationFrame(loop);
  }

  // Bind UI buttons
  function bindEvents() {
    window.addEventListener('resize', resize);

    canvas.addEventListener('pointerdown', (e) => {
      handleCanvasTap(e.clientX, e.clientY);
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = true;
      if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && state.mode === 'playing') {
        pauseGame();
      } else if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && state.mode === 'paused') {
        resumeGame();
      }
      if ((e.key === 'r' || e.key === 'R') && state.mode === 'playing') {
        startLevel(state.currentLevelIdx);
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = false;
    });

    // Touch tilt buttons
    const bindTiltBtn = (el, dirKey) => {
      const setActive = (val) => {
        state.touch[dirKey] = val;
        el.classList.toggle('active', val);
      };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        audio.ensureContext();
        setActive(true);
      });
      el.addEventListener('pointerup', () => setActive(false));
      el.addEventListener('pointerleave', () => setActive(false));
      el.addEventListener('pointercancel', () => setActive(false));
    };
    bindTiltBtn(document.getElementById('btnTiltLeft'), 'left');
    bindTiltBtn(document.getElementById('btnTiltRight'), 'right');

    // Main Menu
    document.getElementById('btnPlayContinue').addEventListener('click', () => {
      audio.ensureContext();
      const idx = Math.min(levels.length - 1, Math.max(0, storage.data.unlockedLevel - 1));
      startLevel(idx);
    });
    document.getElementById('btnLevelSelect').addEventListener('click', () => {
      renderLevelGrid();
      showScreen('levels');
    });
    document.getElementById('btnHowToPlay').addEventListener('click', () => showScreen('guide'));
    document.getElementById('btnSettingsMenu').addEventListener('click', () => {
      state.returnFromSettings = 'menu';
      showScreen('settings');
    });

    // Level Select & Guide Back
    document.getElementById('btnBackFromLevels').addEventListener('click', () => {
      refreshMenuStats();
      showScreen('menu');
    });
    document.getElementById('btnBackFromGuide').addEventListener('click', () => showScreen('menu'));

    // Settings
    document.getElementById('btnBackFromSettings').addEventListener('click', () => {
      showScreen(state.returnFromSettings);
    });
    document.getElementById('optSfx').addEventListener('change', (e) => {
      storage.updateSettings({ sfx: e.target.checked });
      syncSettingsUI();
    });
    document.getElementById('optVolume').addEventListener('input', (e) => {
      storage.updateSettings({ volume: Number(e.target.value) });
      syncSettingsUI();
    });
    document.getElementById('optSensitivity').addEventListener('input', (e) => {
      storage.updateSettings({ sensitivity: Number(e.target.value) });
    });
    document.getElementById('optTouchPads').addEventListener('change', (e) => {
      storage.updateSettings({ touchPads: e.target.checked });
      syncSettingsUI();
    });
    document.getElementById('btnResetProgress').addEventListener('click', () => {
      if (window.confirm('Reset all unlocked levels, stars, and best scores?')) {
        storage.resetProgress();
        refreshMenuStats();
        renderLevelGrid();
      }
    });

    // Pause & HUD buttons
    function pauseGame() {
      if (state.mode !== 'playing') return;
      state.mode = 'paused';
      const cfg = levels[state.currentLevelIdx];
      document.getElementById('pauseLevelInfo').textContent = `Level ${cfg.id}: ${cfg.name}`;
      showScreen('pause');
    }
    function resumeGame() {
      if (state.mode !== 'paused') return;
      state.mode = 'playing';
      showScreen(null);
    }

    document.getElementById('btnPause').addEventListener('click', pauseGame);
    document.getElementById('btnRestartTop').addEventListener('click', () => startLevel(state.currentLevelIdx));
    document.getElementById('btnResume').addEventListener('click', resumeGame);
    document.getElementById('btnRestartPause').addEventListener('click', () => startLevel(state.currentLevelIdx));
    document.getElementById('btnSettingsPause').addEventListener('click', () => {
      state.returnFromSettings = 'pause';
      showScreen('settings');
    });
    document.getElementById('btnLevelsPause').addEventListener('click', () => {
      renderLevelGrid();
      showScreen('levels');
    });
    document.getElementById('btnMenuPause').addEventListener('click', () => {
      state.mode = 'menu';
      refreshMenuStats();
      showScreen('menu');
    });

    // Level Complete
    document.getElementById('btnNextLevel').addEventListener('click', () => {
      const next = state.currentLevelIdx + 1;
      if (next < levels.length) startLevel(next);
    });
    document.getElementById('btnReplayComplete').addEventListener('click', () => startLevel(state.currentLevelIdx));
    document.getElementById('btnLevelsComplete').addEventListener('click', () => {
      renderLevelGrid();
      showScreen('levels');
    });

    // Game Over
    document.getElementById('btnRetry').addEventListener('click', () => startLevel(state.currentLevelIdx));
    document.getElementById('btnLevelsGameOver').addEventListener('click', () => {
      renderLevelGrid();
      showScreen('levels');
    });
    document.getElementById('btnMenuGameOver').addEventListener('click', () => {
      state.mode = 'menu';
      refreshMenuStats();
      showScreen('menu');
    });

    // Final Victory
    document.getElementById('btnVictoryLevels').addEventListener('click', () => {
      renderLevelGrid();
      showScreen('levels');
    });
    document.getElementById('btnVictoryMenu').addEventListener('click', () => {
      state.mode = 'menu';
      refreshMenuStats();
      showScreen('menu');
    });
  }

  // Initialize
  resize();
  syncSettingsUI();
  refreshMenuStats();
  bindEvents();
  requestAnimationFrame(loop);
})(window);
