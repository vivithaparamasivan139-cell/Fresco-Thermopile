/**
 * Tilting scaffold beam & fragile crystal payload physics + hazard collision detection.
 */
(function (global) {
  'use strict';

  class BeamPhysics {
    constructor(levelCfg) {
      this.cfg = levelCfg;
      this.beamHalfWidth = 175;
      this.angle = 0; // radians
      this.angularVel = 0;
      this.crystalX = 0; // local coordinate along beam (-beamHalfWidth .. +beamHalfWidth)
      this.crystalVel = 0;
      this.crystalRadius = 17;
      this.health = 100;
      this.inHarmonyZone = true;
      this.harmonyThreshold = 46;

      this.plasterChunks = [];
      this.amberOrbs = [];
      this.particles = [];

      this.plasterTimer = 1.5;
      this.orbTimer = 3.5;
      this.steamTimer = 0;
      this.steamActive = 0; // remaining seconds of gust
      this.steamDir = 1;

      this.pendulumAngle = 0;
      this.pendulumTime = 0;
      this.pendulumCooldown = 0;
    }

    applyRecoil(strength) {
      this.angularVel += (Math.random() < 0.5 ? -1 : 1) * strength;
    }

    update(dt, inputDir, sensitivity, beamCenterX, beamCenterY) {
      if (dt <= 0) {
        return {
          fellOff: false,
          hitDamage: 0,
          collectedOrb: false,
          shattered: false
        };
      }
      const sens = sensitivity / 100;
      const tiltTorque = inputDir * 2.9 * sens;

      // Natural slight restoring spring + player control
      this.angularVel += (tiltTorque - this.angle * 0.9) * dt * 2.2;
      this.angularVel *= Math.pow(0.08, dt); // angular damping
      this.angle += this.angularVel * dt;

      if (this.angle > this.cfg.beamMaxAngle) {
        this.angle = this.cfg.beamMaxAngle;
        this.angularVel = Math.min(0, this.angularVel);
      } else if (this.angle < -this.cfg.beamMaxAngle) {
        this.angle = -this.cfg.beamMaxAngle;
        this.angularVel = Math.max(0, this.angularVel);
      }

      // Steam draft gusts (Levels 3+)
      if (this.cfg.steamInterval > 0) {
        this.steamTimer += dt;
        if (this.steamTimer >= this.cfg.steamInterval) {
          this.steamTimer = 0;
          this.steamActive = 2.0;
          this.steamDir = Math.random() < 0.5 ? -1 : 1;
        }
      }
      let gustForce = 0;
      if (this.steamActive > 0) {
        this.steamActive = Math.max(0, this.steamActive - dt);
        gustForce = this.steamDir * 95;
      }

      // Crystal sliding along tilted beam
      const accel = this.cfg.beamGravity * Math.sin(this.angle) + gustForce;
      this.crystalVel += accel * dt;
      this.crystalVel *= Math.pow(0.45, dt); // surface friction
      this.crystalX += this.crystalVel * dt;

      // Golden Harmony Zone check
      this.inHarmonyZone = Math.abs(this.crystalX) <= this.harmonyThreshold;

      // Check falling off the beam
      let fellOff = false;
      if (Math.abs(this.crystalX) > this.beamHalfWidth - 4) {
        fellOff = true;
      }

      // World position of crystal
      const cosA = Math.cos(this.angle);
      const sinA = Math.sin(this.angle);
      const cx = beamCenterX + this.crystalX * cosA;
      const cy = beamCenterY + this.crystalX * sinA - this.crystalRadius - 7;

      let events = {
        fellOff,
        hitDamage: 0,
        collectedOrb: false,
        shattered: false
      };

      // Spawn falling plaster chunks
      if (this.cfg.plasterInterval > 0) {
        this.plasterTimer += dt;
        if (this.plasterTimer >= this.cfg.plasterInterval) {
          this.plasterTimer = 0;
          this.plasterChunks.push({
            x: beamCenterX + (Math.random() * 2 - 1) * (this.beamHalfWidth - 18),
            y: beamCenterY - 220,
            vy: 120 + Math.random() * 65,
            r: 11 + Math.random() * 5,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 5
          });
        }
      }

      // Spawn Golden Amber Orbs (reward collectibles)
      if (this.cfg.orbInterval > 0) {
        this.orbTimer += dt;
        if (this.orbTimer >= this.cfg.orbInterval) {
          this.orbTimer = 0;
          this.amberOrbs.push({
            x: beamCenterX + (Math.random() * 2 - 1) * (this.beamHalfWidth - 35),
            y: beamCenterY - 210,
            vy: 78,
            r: 12,
            phase: Math.random() * Math.PI * 2
          });
        }
      }

      // Update plaster chunks & collision with crystal
      for (let i = this.plasterChunks.length - 1; i >= 0; i--) {
        const p = this.plasterChunks[i];
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        const dx = p.x - cx;
        const dy = p.y - cy;
        if (dx * dx + dy * dy <= (p.r + this.crystalRadius) * (p.r + this.crystalRadius)) {
          this.health = Math.max(0, this.health - 24);
          events.hitDamage += 24;
          this.crystalVel += (dx >= 0 ? -1 : 1) * 110;
          this.spawnBurst(cx, cy, '#d95a38', 12);
          this.plasterChunks.splice(i, 1);
          continue;
        }

        if (p.y > beamCenterY + 120) {
          this.plasterChunks.splice(i, 1);
        }
      }

      // Update amber orbs & collision with crystal
      for (let i = this.amberOrbs.length - 1; i >= 0; i--) {
        const o = this.amberOrbs[i];
        o.y += o.vy * dt;
        o.phase += dt * 4;

        const dx = o.x - cx;
        const dy = o.y - cy;
        if (dx * dx + dy * dy <= (o.r + this.crystalRadius + 4) * (o.r + this.crystalRadius + 4)) {
          this.health = Math.min(100, this.health + 15);
          events.collectedOrb = true;
          this.spawnBurst(cx, cy, '#ffd369', 14);
          this.amberOrbs.splice(i, 1);
          continue;
        }

        if (o.y > beamCenterY + 110) {
          this.amberOrbs.splice(i, 1);
        }
      }

      // Swinging Plumb-Bob hazard (Levels 4+)
      if (this.cfg.pendulumEnabled) {
        this.pendulumTime += dt * 1.65;
        this.pendulumAngle = Math.sin(this.pendulumTime) * 0.72;
        if (this.pendulumCooldown > 0) this.pendulumCooldown -= dt;

        const pivotX = beamCenterX;
        const pivotY = beamCenterY - 175;
        const bobLen = 152;
        const bobX = pivotX + Math.sin(this.pendulumAngle) * bobLen;
        const bobY = pivotY + Math.cos(this.pendulumAngle) * bobLen;
        const bobR = 16;

        const dx = bobX - cx;
        const dy = bobY - cy;
        if (this.pendulumCooldown <= 0 && dx * dx + dy * dy <= (bobR + this.crystalRadius) * (bobR + this.crystalRadius)) {
          this.pendulumCooldown = 1.1;
          this.health = Math.max(0, this.health - 22);
          events.hitDamage += 22;
          this.crystalVel += (dx >= 0 ? -1 : 1) * 145;
          this.spawnBurst(cx, cy, '#ff8e42', 12);
        }
      }

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 180 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      if (this.health <= 0) {
        events.shattered = true;
      }

      return events;
    }

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 130;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          r: 2.5 + Math.random() * 3,
          color,
          life: 0.45 + Math.random() * 0.3
        });
      }
    }
  }

  global.BeamPhysics = BeamPhysics;
})(window);
