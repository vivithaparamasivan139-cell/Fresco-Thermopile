/**
 * Plaster-mosaic thermopile network & harvest-driven thermal flow logic.
 */
(function (global) {
  'use strict';

  // Directions: 0=N, 1=E, 2=S, 3=W
  const DX = [0, 1, 0, -1];
  const DY = [-1, 0, 1, 0];
  const OPPOSITE = [2, 3, 0, 1];

  const BASE_PORTS = {
    E: [0, 1, 2, 3],
    D: [0, 1, 2, 3],
    S: [0, 2],       // N-S at rot 0
    C: [0, 1],       // N-E at rot 0
    T: [0, 1, 3],    // N-E-W at rot 0
    X: [0, 1, 2, 3], // All 4
    '.': []
  };

  function getPorts(type, rot) {
    const base = BASE_PORTS[type] || [];
    if (type === 'E' || type === 'D' || type === 'X' || type === '.') return base;
    return base.map((d) => (d + rot) % 4);
  }

  class ThermopileNetwork {
    constructor(levelCfg) {
      this.cfg = levelCfg;
      this.cols = levelCfg.cols;
      this.rows = levelCfg.rows;
      this.grid = [];
      this.embers = [];
      this.doors = [];
      this.calcifyTimer = 0;
      this.sparks = [];
      this.initGrid();
    }

    initGrid() {
      this.grid = [];
      this.embers = [];
      this.doors = [];

      for (let r = 0; r < this.rows; r++) {
        const row = [];
        for (let c = 0; c < this.cols; c++) {
          const type = this.cfg.layout[r][c];
          const rot = (this.cfg.initialRotations[r] && this.cfg.initialRotations[r][c]) || 0;
          const tile = {
            r,
            c,
            type,
            rot: rot % 4,
            energized: false,
            heatLevel: type === 'E' ? 100 : 0,
            targetHeat: this.cfg.doorTargetHeat,
            powered: false,
            crust: 0, // 0 = clean, 1-2 = calcified lime crust hits remaining
            pulse: 0
          };
          row.push(tile);
          if (type === 'E') this.embers.push(tile);
          if (type === 'D') this.doors.push(tile);
        }
        this.grid.push(row);
      }

      this.recomputeConnections();
    }

    isRotatable(tile) {
      return tile.type === 'S' || tile.type === 'C' || tile.type === 'T';
    }

    interactTile(r, c) {
      const tile = this.grid[r] && this.grid[r][c];
      if (!tile) return { action: 'none' };

      if (tile.crust > 0) {
        tile.crust -= 1;
        tile.pulse = 1;
        this.recomputeConnections();
        return { action: 'chip', tile };
      }

      if (tile.type === 'E') {
        const prev = tile.heatLevel;
        tile.heatLevel = Math.min(100, tile.heatLevel + 28);
        tile.pulse = 1;
        return { action: 'rekindle', tile, gained: tile.heatLevel - prev };
      }

      if (this.isRotatable(tile)) {
        tile.rot = (tile.rot + 1) % 4;
        tile.pulse = 1;
        this.recomputeConnections();
        return { action: 'rotate', tile };
      }

      return { action: 'none' };
    }

    recomputeConnections() {
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          this.grid[r][c].energized = false;
        }
      }

      // BFS from each warm ember (> 5 heat)
      const queue = [];
      for (const ember of this.embers) {
        if (ember.heatLevel > 4) {
          ember.energized = true;
          queue.push(ember);
        }
      }

      while (queue.length > 0) {
        const cur = queue.shift();
        const ports = getPorts(cur.type, cur.rot);
        for (const dir of ports) {
          const nr = cur.r + DY[dir];
          const nc = cur.c + DX[dir];
          if (nr < 0 || nr >= this.rows || nc < 0 || nc >= this.cols) continue;
          const next = this.grid[nr][nc];
          if (next.type === '.' || next.crust > 0 || next.energized) continue;
          const nextPorts = getPorts(next.type, next.rot);
          if (nextPorts.includes(OPPOSITE[dir])) {
            next.energized = true;
            queue.push(next);
          }
        }
      }
    }

    update(dt, harmonyMultiplier) {
      if (dt <= 0) {
        return { newlyPoweredDoors: 0, heatTransferred: 0 };
      }
      let newlyPoweredDoors = 0;
      let heatTransferred = 0;

      // Cool down embers
      for (const ember of this.embers) {
        ember.heatLevel = Math.max(0, ember.heatLevel - this.cfg.emberCoolRate * dt);
      }

      // Recompute if an ember cooled to 0
      this.recomputeConnections();

      // Count active warm embers feeding network
      const warmEmbers = this.embers.filter((e) => e.heatLevel > 4);
      const avgEmberFactor =
        warmEmbers.length > 0
          ? warmEmbers.reduce((s, e) => s + e.heatLevel / 100, 0) / warmEmbers.length
          : 0;

      // Charge energized doors
      for (const door of this.doors) {
        if (door.powered) continue;
        if (door.energized && avgEmberFactor > 0) {
          const delta = this.cfg.heatFlowRate * avgEmberFactor * harmonyMultiplier * dt;
          door.heatLevel = Math.min(door.targetHeat, door.heatLevel + delta);
          heatTransferred += delta;
          if (door.heatLevel >= door.targetHeat) {
            door.powered = true;
            door.pulse = 1.4;
            newlyPoweredDoors += 1;
          }
        } else {
          // Slight thermal dissipation when disconnected
          door.heatLevel = Math.max(0, door.heatLevel - 2.2 * dt);
        }
      }

      // Calcifying lime crust hazard (Levels 3+)
      if (this.cfg.calcifyInterval > 0) {
        this.calcifyTimer += dt;
        if (this.calcifyTimer >= this.cfg.calcifyInterval) {
          this.calcifyTimer = 0;
          const candidates = [];
          for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
              const t = this.grid[r][c];
              if (this.isRotatable(t) && t.crust === 0) {
                candidates.push(t);
              }
            }
          }
          if (candidates.length > 0) {
            const chosen = candidates[Math.floor(Math.random() * candidates.length)];
            chosen.crust = 2;
            chosen.pulse = 1;
            this.recomputeConnections();
          }
        }
      }

      // Decay visual pulses
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const t = this.grid[r][c];
          if (t.pulse > 0) t.pulse = Math.max(0, t.pulse - dt * 2.5);
        }
      }

      // Update conduit flow sparks
      if (Math.random() < dt * 8) {
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            const t = this.grid[r][c];
            if (t.energized && t.type !== '.' && Math.random() < 0.14) {
              this.sparks.push({
                r,
                c,
                life: 0.75,
                maxLife: 0.75,
                ox: (Math.random() - 0.5) * 0.4,
                oy: (Math.random() - 0.5) * 0.4
              });
            }
          }
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        this.sparks[i].life -= dt;
        if (this.sparks[i].life <= 0) this.sparks.splice(i, 1);
      }

      return {
        newlyPoweredDoors,
        heatTransferred,
        allDoorsPowered: this.doors.every((d) => d.powered),
        poweredCount: this.doors.filter((d) => d.powered).length,
        totalDoors: this.doors.length
      };
    }

    boostAllEmbers(amount) {
      for (const e of this.embers) {
        e.heatLevel = Math.min(100, e.heatLevel + amount);
        e.pulse = 1;
      }
      this.recomputeConnections();
    }
  }

  ThermopileNetwork.getPorts = getPorts;
  global.ThermopileNetwork = ThermopileNetwork;
})(window);
