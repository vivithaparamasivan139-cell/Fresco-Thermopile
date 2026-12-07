/**
 * Procedural Web Audio synthesizer for Fresco Thermophile.
 * Zero external audio assets required; works offline & on Android WebView.
 */
(function (global) {
  'use strict';

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.volume = 0.75;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    configure(enabled, volumePct) {
      this.enabled = Boolean(enabled);
      this.volume = Math.max(0, Math.min(1, Number(volumePct) / 100));
    }

    playTone(freq, duration, type = 'sine', gainScale = 0.25, slideTo = null) {
      const ctx = this.ensureContext();
      if (!ctx || this.volume <= 0) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
      }

      const peak = Math.max(0.001, this.volume * gainScale);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    rotateTile() {
      this.playTone(420, 0.08, 'triangle', 0.22, 560);
    }

    chipLime() {
      this.playTone(260, 0.09, 'square', 0.16, 150);
    }

    rekindleEmber() {
      this.playTone(300, 0.18, 'sawtooth', 0.15, 580);
      setTimeout(() => this.playTone(620, 0.14, 'sine', 0.14, 780), 45);
    }

    collectOrb() {
      this.playTone(660, 0.12, 'sine', 0.22, 880);
      setTimeout(() => this.playTone(880, 0.18, 'triangle', 0.18, 1180), 70);
    }

    doorPowered() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, 0.22, 'triangle', 0.2), idx * 75);
      });
    }

    crystalHit() {
      this.playTone(180, 0.22, 'sawtooth', 0.28, 85);
    }

    levelWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, 0.28, 'triangle', 0.24), idx * 95);
      });
    }

    gameOver() {
      const notes = [320, 260, 195, 140];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, 0.26, 'sawtooth', 0.2), idx * 110);
      });
    }
  }

  global.FrescoAudio = new SoundManager();
})(window);
