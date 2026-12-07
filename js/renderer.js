/**
 * 2D HTML5 Canvas renderer for G0923: Fresco Thermophile.
 */
(function (global) {
  'use strict';

  class GameRenderer {
    getLayout(width, height, cols, rows) {
      const topPad = Math.max(76, height * 0.14);
      const bottomZone = Math.max(195, height * 0.34);
      const availH = Math.max(150, height - topPad - bottomZone);
      const availW = Math.min(width - 36, 560);

      const tileSize = Math.floor(Math.min(availW / cols, availH / rows, 84));
      const gridW = tileSize * cols;
      const gridH = tileSize * rows;
      const gridX = Math.floor((width - gridW) / 2);
      const gridY = Math.floor(topPad + (availH - gridH) / 2);

      const beamCenterX = width / 2;
      const beamCenterY = Math.min(height - 96, gridY + gridH + Math.max(110, bottomZone * 0.45));

      return {
        tileSize,
        gridX,
        gridY,
        gridW,
        gridH,
        beamCenterX,
        beamCenterY
      };
    }

    render(ctx, width, height, state) {
      const { network, physics, limeProgress, time } = state;
      const layout = this.getLayout(width, height, network.cols, network.rows);

      this.drawDomeBackground(ctx, width, height, limeProgress);
      this.drawThermopileGrid(ctx, layout, network, time);
      this.drawBeamSection(ctx, layout, physics, time);
      this.drawLimeEncroachment(ctx, width, height, limeProgress);
    }

    drawDomeBackground(ctx, w, h, limeProgress) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#3a2216');
      grad.addColorStop(0.5, '#4e2f1e');
      grad.addColorStop(1, '#26160e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle Renaissance dome ribs / arches
      ctx.save();
      ctx.strokeStyle = 'rgba(228, 169, 53, 0.11)';
      ctx.lineWidth = 2;
      const cx = w / 2;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(cx, h * 0.92, Math.max(w, h) * (0.28 * i), Math.PI, 0);
        ctx.stroke();
      }

      // Vertical timber scaffolding poles
      ctx.fillStyle = 'rgba(28, 16, 10, 0.45)';
      ctx.fillRect(w * 0.06, 0, 10, h);
      ctx.fillRect(w * 0.94 - 10, 0, 10, h);
      ctx.restore();
    }

    drawThermopileGrid(ctx, layout, network, time) {
      const { tileSize, gridX, gridY, gridW, gridH } = layout;

      // Scaffold frame behind mosaic
      ctx.save();
      ctx.fillStyle = 'rgba(26, 15, 9, 0.72)';
      ctx.strokeStyle = '#9c622b';
      ctx.lineWidth = 3;
      this.roundRect(ctx, gridX - 10, gridY - 10, gridW + 20, gridH + 20, 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      for (let r = 0; r < network.rows; r++) {
        for (let c = 0; c < network.cols; c++) {
          const tile = network.grid[r][c];
          const x = gridX + c * tileSize;
          const y = gridY + r * tileSize;
          this.drawTile(ctx, tile, x, y, tileSize, time);
        }
      }

      // Thermal flow sparks
      for (const sp of network.sparks) {
        const sx = gridX + (sp.c + 0.5 + sp.ox) * tileSize;
        const sy = gridY + (sp.r + 0.5 + sp.oy) * tileSize;
        const alpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = `rgba(255, 211, 105, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawTile(ctx, tile, x, y, size, time) {
      const pad = 4;
      const tx = x + pad;
      const ty = y + pad;
      const ts = size - pad * 2;
      const cx = x + size / 2;
      const cy = y + size / 2;

      ctx.save();

      // Base plaster tile
      if (tile.type === '.') {
        ctx.fillStyle = '#3b281c';
        ctx.strokeStyle = '#5c412e';
      } else if (tile.energized) {
        ctx.fillStyle = '#4a2c18';
        ctx.strokeStyle = '#e4a935';
      } else {
        ctx.fillStyle = '#d9c6a5';
        ctx.strokeStyle = '#8b633c';
      }

      ctx.lineWidth = tile.pulse > 0 ? 3 : 1.5;
      this.roundRect(ctx, tx, ty, ts, ts, 8);
      ctx.fill();
      ctx.stroke();

      // Draw conduits if not stone
      if (tile.type !== '.') {
        const ports = global.ThermopileNetwork.getPorts(tile.type, tile.rot);
        const conduitColor = tile.energized ? '#ff9d3b' : '#7a5430';
        const glowColor = tile.energized ? 'rgba(255, 162, 56, 0.55)' : 'transparent';

        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(6, ts * 0.19);
        ctx.strokeStyle = conduitColor;
        if (tile.energized) {
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = 10;
        }

        const half = size / 2 - pad;
        for (const dir of ports) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          if (dir === 0) ctx.lineTo(cx, cy - half);
          if (dir === 1) ctx.lineTo(cx + half, cy);
          if (dir === 2) ctx.lineTo(cx, cy + half);
          if (dir === 3) ctx.lineTo(cx - half, cy);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;

        // Center hub
        ctx.fillStyle = tile.energized ? '#ffd369' : '#634123';
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Special node: Cooling Ember
      if (tile.type === 'E') {
        const heatRatio = tile.heatLevel / 100;
        const r = ts * 0.31;
        ctx.fillStyle = '#2b180e';
        ctx.beginPath();
        ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
        ctx.fill();

        const flicker = 1 + Math.sin(time * 9 + tile.r) * 0.08;
        ctx.fillStyle = heatRatio > 0.2 ? '#ff6a2b' : '#6e5243';
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(4, r * heatRatio * flicker), 0, Math.PI * 2);
        ctx.fill();

        // Heat ring
        ctx.strokeStyle = '#ffd369';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * heatRatio);
        ctx.stroke();
      }

      // Special node: Auxiliary Door
      if (tile.type === 'D') {
        const ratio = Math.min(1, tile.heatLevel / tile.targetHeat);
        const r = ts * 0.33;

        ctx.fillStyle = tile.powered ? '#2e7d47' : '#332419';
        ctx.strokeStyle = tile.powered ? '#8df5a6' : '#c98838';
        ctx.lineWidth = 2.5;
        this.roundRect(ctx, cx - r, cy - r, r * 2, r * 2, 6);
        ctx.fill();
        ctx.stroke();

        // Charge arc
        ctx.strokeStyle = tile.powered ? '#a7ffbe' : '#ff9d3b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();

        ctx.fillStyle = '#fff8eb';
        ctx.font = `bold ${Math.max(10, Math.floor(ts * 0.24))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tile.powered ? '✓' : `${Math.floor(ratio * 100)}%`, cx, cy);
      }

      // Calcified Lime Crust overlay
      if (tile.crust > 0) {
        ctx.fillStyle = tile.crust === 2 ? 'rgba(232, 224, 206, 0.88)' : 'rgba(232, 224, 206, 0.56)';
        this.roundRect(ctx, tx, ty, ts, ts, 8);
        ctx.fill();
        ctx.strokeStyle = '#8b7e6a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx + 8, ty + 8);
        ctx.lineTo(tx + ts - 10, ty + ts - 10);
        ctx.moveTo(tx + ts - 10, ty + 10);
        ctx.lineTo(tx + 12, ty + ts - 12);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawBeamSection(ctx, layout, physics, time) {
      const cx = layout.beamCenterX;
      const cy = layout.beamCenterY;
      const halfW = physics.beamHalfWidth;

      // Steam draft visual
      if (physics.steamActive > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(220, 240, 255, 0.35)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const y = cy - 70 + i * 20;
          const xStart = cx - 180 + ((time * 280 * physics.steamDir + i * 55) % 360);
          ctx.beginPath();
          ctx.moveTo(xStart, y);
          ctx.lineTo(xStart + 38 * physics.steamDir, y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Swinging Plumb-Bob (Levels 4+)
      if (physics.cfg.pendulumEnabled) {
        const pivotX = cx;
        const pivotY = cy - 175;
        const bobLen = 152;
        const bobX = pivotX + Math.sin(physics.pendulumAngle) * bobLen;
        const bobY = pivotY + Math.cos(physics.pendulumAngle) * bobLen;

        ctx.save();
        ctx.strokeStyle = '#c29b61';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        ctx.fillStyle = '#9c622b';
        ctx.strokeStyle = '#ffd369';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bobX, bobY, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Fulcrum & ropes
      ctx.save();
      ctx.strokeStyle = 'rgba(214, 177, 118, 0.45)';
      ctx.lineWidth = 2;
      const leftX = cx - halfW * Math.cos(physics.angle);
      const leftY = cy - halfW * Math.sin(physics.angle);
      const rightX = cx + halfW * Math.cos(physics.angle);
      const rightY = cy + halfW * Math.sin(physics.angle);

      ctx.beginPath();
      ctx.moveTo(cx - 120, cy - 140);
      ctx.lineTo(leftX + 12, leftY);
      ctx.moveTo(cx + 120, cy - 140);
      ctx.lineTo(rightX - 12, rightY);
      ctx.stroke();

      // Fulcrum base
      ctx.fillStyle = '#75471c';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 4);
      ctx.lineTo(cx - 22, cy + 42);
      ctx.lineTo(cx + 22, cy + 42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Tilting Beam
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(physics.angle);

      ctx.fillStyle = '#8b5424';
      ctx.strokeStyle = '#47280d';
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, -halfW, -7, halfW * 2, 14, 6);
      ctx.fill();
      ctx.stroke();

      // Golden Harmony Zone indicator
      ctx.fillStyle = physics.inHarmonyZone ? 'rgba(255, 211, 105, 0.72)' : 'rgba(228, 169, 53, 0.35)';
      ctx.fillRect(-physics.harmonyThreshold, -7, physics.harmonyThreshold * 2, 14);

      // End stoppers
      ctx.fillStyle = '#c63d2f';
      ctx.fillRect(-halfW, -11, 6, 22);
      ctx.fillRect(halfW - 6, -11, 6, 22);

      // Fragile Crystal Payload
      const cr = physics.crystalRadius;
      const cryX = physics.crystalX;
      const cryY = -cr - 7;

      if (physics.inHarmonyZone) {
        ctx.shadowColor = '#6be7f7';
        ctx.shadowBlur = 16;
      }

      ctx.fillStyle = '#2fc4d8';
      ctx.strokeStyle = '#e0fbff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cryX, cryY - cr);
      ctx.lineTo(cryX + cr * 0.85, cryY);
      ctx.lineTo(cryX, cryY + cr);
      ctx.lineTo(cryX - cr * 0.85, cryY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner crystal facet
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.beginPath();
      ctx.moveTo(cryX, cryY - cr * 0.65);
      ctx.lineTo(cryX + cr * 0.4, cryY);
      ctx.lineTo(cryX, cryY + cr * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Falling Plaster Chunks
      for (const p of physics.plasterChunks) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = '#cfc1ab';
        ctx.strokeStyle = '#736553';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-p.r, -p.r * 0.5);
        ctx.lineTo(p.r * 0.4, -p.r);
        ctx.lineTo(p.r, p.r * 0.4);
        ctx.lineTo(-p.r * 0.4, p.r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Golden Amber Orbs
      for (const o of physics.amberOrbs) {
        ctx.save();
        ctx.shadowColor = '#ffd369';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffbe3d';
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r + Math.sin(o.phase) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Impact Particles
      for (const pt of physics.particles) {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawLimeEncroachment(ctx, w, h, limeProgress) {
      if (limeProgress <= 0.05) return;
      const border = Math.min(48, limeProgress * 48);
      ctx.save();
      ctx.strokeStyle = `rgba(229, 217, 194, ${0.15 + limeProgress * 0.45})`;
      ctx.lineWidth = border;
      ctx.strokeRect(0, 0, w, h);
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  global.GameRenderer = GameRenderer;
})(window);
