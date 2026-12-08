import { BIOMES } from '../data/biomes';
import { BOARD_H, BOARD_W, TILE_SIZE } from '../data/tiles';
import { Simulation } from '../core/Simulation';
import { renderTilemap } from './AutotileRenderer';
import { drawTowerSprite, drawUnitSprite } from './ProceduralPixelSprites';

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  sim: Simulation,
  cam: Camera,
  width: number,
  height: number,
  highlightPads: boolean
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0f1318';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  const shakeX = sim.screenShake > 0 ? (Math.random() - 0.5) * sim.screenShake : 0;
  const shakeY = sim.screenShake > 0 ? (Math.random() - 0.5) * sim.screenShake : 0;
  ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  const biome = BIOMES[sim.biomeId];
  renderTilemap(ctx, sim.map, biome, sim.time);

  // Highlight empty T pads when placing a tower
  if (highlightPads) {
    const pulse = 0.45 + 0.35 * Math.sin(sim.time * 6);
    ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
    ctx.lineWidth = 3;
    for (let gy = 0; gy < 18; gy++) {
      for (let gx = 0; gx < 30; gx++) {
        if (sim.map.isBuildable(gx, gy) && !sim.towers.some((t) => t.gx === gx && t.gy === gy)) {
          ctx.strokeRect(gx * TILE_SIZE + 3, gy * TILE_SIZE + 3, TILE_SIZE - 6, TILE_SIZE - 6);
        }
      }
    }
  }

  // Dropped crates
  for (const c of sim.crates) {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(c.x - 9, c.y - 7, 18, 14);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x - 9, c.y - 7, 18, 14);
  }

  // Towers
  for (const t of sim.towers) {
    drawTowerSprite(ctx, t);
    if (sim.selectedTowerId === t.id) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Units
  for (const u of sim.units) {
    if (u.team === 'enemy' && !u.revealed) {
      ctx.globalAlpha = 0.25;
    }
    drawUnitSprite(ctx, u);
    ctx.globalAlpha = 1;

    if (u.type === 'hero' && sim.selectedHero) {
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + 12, 18, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Projectiles
  for (const p of sim.projectiles) {
    ctx.fillStyle = p.isArtillery ? '#f97316' : '#fde047';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.isArtillery ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // FX
  for (const f of sim.fx) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillRect(f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
    ctx.globalAlpha = 1;
  }

  // Board outline
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, BOARD_W, BOARD_H);

  ctx.restore();
}
