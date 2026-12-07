/**
 * Persistent save manager using localStorage.
 * Automatically stores unlocked levels, stars, best scores, and settings.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'fresco_thermophile_save_v1';

  const DEFAULT_SAVE = {
    unlockedLevel: 1,
    stars: {},
    bestScores: {},
    settings: {
      sfx: true,
      volume: 75,
      sensitivity: 100,
      touchPads: true
    }
  };

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_SAVE));
  }

  class SaveStorage {
    constructor() {
      this.data = this.load();
    }

    load() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return cloneDefault();
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
          stars: parsed.stars || {},
          bestScores: parsed.bestScores || {},
          settings: {
            sfx: parsed.settings && parsed.settings.sfx !== undefined ? Boolean(parsed.settings.sfx) : true,
            volume: parsed.settings && parsed.settings.volume !== undefined ? Number(parsed.settings.volume) : 75,
            sensitivity: parsed.settings && parsed.settings.sensitivity !== undefined ? Number(parsed.settings.sensitivity) : 100,
            touchPads: parsed.settings && parsed.settings.touchPads !== undefined ? Boolean(parsed.settings.touchPads) : true
          }
        };
      } catch (err) {
        return cloneDefault();
      }
    }

    save() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (err) {
        // Ignore storage quota errors in restricted environments
      }
    }

    recordLevelWin(levelId, totalLevels, starsEarned, score) {
      const prevStars = Number(this.data.stars[levelId]) || 0;
      const prevBest = Number(this.data.bestScores[levelId]) || 0;

      if (starsEarned > prevStars) this.data.stars[levelId] = starsEarned;
      if (score > prevBest) this.data.bestScores[levelId] = score;

      if (levelId >= this.data.unlockedLevel && levelId < totalLevels) {
        this.data.unlockedLevel = levelId + 1;
      }
      this.save();
    }

    updateSettings(partial) {
      const next = Object.assign({}, this.data.settings, partial);
      next.volume = Math.max(0, Math.min(100, Number(next.volume) || 0));
      next.sensitivity = Math.max(25, Math.min(200, Number(next.sensitivity) || 100));
      this.data.settings = next;
      this.save();
    }

    resetProgress() {
      const keepSettings = this.data.settings;
      this.data = cloneDefault();
      this.data.settings = keepSettings;
      this.save();
    }

    getTotalStars() {
      return Object.values(this.data.stars).reduce((sum, s) => sum + (Number(s) || 0), 0);
    }

    getTotalCampaignScore() {
      return Object.values(this.data.bestScores).reduce((sum, s) => sum + (Number(s) || 0), 0);
    }
  }

  global.FrescoStorage = new SaveStorage();
})(window);
