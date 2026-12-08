import { BiomePalette } from '../data/biomes';
import { COLS, ROWS, TILE_SIZE } from '../data/tiles';
import { GridMap } from '../core/GridMap';

export function renderTilemap(ctx: CanvasRenderingContext2D, map: GridMap, biome: BiomePalette, time: number): void {
  ctx.imageSmoothingEnabled = false;

  for (let gy = 0; gy < ROWS; gy++) {
    for (let gx = 0; gx < COLS; gx++) {
      const code = map.get(gx, gy);
      const x = gx * TILE_SIZE;
      const y = gy * TILE_SIZE;

      // Base layer
      if (code === '.' || code === 'B' || code === 'W' || code === 'C' || code === '1' || code === '2') {
        ctx.fillStyle = biome.pathBase;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        // Subtle deterministic texture specks
        ctx.fillStyle = biome.pathSpeck;
        if ((gx * 7 + gy * 13) % 3 === 0) ctx.fillRect(x + 8, y + 10, 6, 4);
        if ((gx * 11 + gy * 5) % 4 === 0) ctx.fillRect(x + 28, y + 30, 8, 4);

        // 4-neighbor Autotile: draw trench edge ONLY when adjacent to non-walkable terrain
        const isPathLike = (nx: number, ny: number) => {
          const c = map.get(nx, ny);
          return c === '.' || c === 'B' || c === 'W' || c === 'C' || c === '1' || c === '2';
        };
        ctx.fillStyle = biome.trenchEdge;
        if (!isPathLike(gx, gy - 1)) ctx.fillRect(x, y, TILE_SIZE, 6);
        if (!isPathLike(gx, gy + 1)) ctx.fillRect(x, y + TILE_SIZE - 5, TILE_SIZE, 5);
        if (!isPathLike(gx - 1, gy)) ctx.fillRect(x, y, 5, TILE_SIZE);
        if (!isPathLike(gx + 1, gy)) ctx.fillRect(x + TILE_SIZE - 5, y, 5, TILE_SIZE);
      } else if (code === '~') {
        // Seamless Water with shoreline only on outer boundary
        ctx.fillStyle = biome.water;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = biome.waterRipple;
        const shift = Math.floor(Math.sin(time * 2 + gx + gy) * 4);
        ctx.fillRect(x + 10 + shift, y + 16, 14, 3);
        ctx.fillRect(x + 22 - shift, y + 32, 12, 3);
        ctx.fillStyle = biome.trenchEdge;
        if (map.get(gx, gy - 1) !== '~') ctx.fillRect(x, y, TILE_SIZE, 4);
        if (map.get(gx, gy + 1) !== '~') ctx.fillRect(x, y + TILE_SIZE - 4, TILE_SIZE, 4);
        if (map.get(gx - 1, gy) !== '~') ctx.fillRect(x, y, 4, TILE_SIZE);
        if (map.get(gx + 1, gy) !== '~') ctx.fillRect(x + TILE_SIZE - 4, y, 4, TILE_SIZE);
      } else {
        ctx.fillStyle = biome.highGround;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = biome.highGroundSpeck;
        if ((gx + gy) % 2 === 0) ctx.fillRect(x + 6, y + 6, 8, 6);
      }

      // Overlay features
      if (code === 'T') {
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        // Yellow-black hazard corner brackets
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + 4, y + 4, 8, 8);
        ctx.fillRect(x + TILE_SIZE - 12, y + 4, 8, 8);
        ctx.fillRect(x + 4, y + TILE_SIZE - 12, 8, 8);
        ctx.fillRect(x + TILE_SIZE - 12, y + TILE_SIZE - 12, 8, 8);
      } else if (code === '#') {
        ctx.fillStyle = biome.rock;
        ctx.fillRect(x + 5, y + 6, TILE_SIZE - 10, TILE_SIZE - 10);
        ctx.fillStyle = biome.rockHi;
        ctx.fillRect(x + 8, y + 8, TILE_SIZE - 22, 12);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 5, y + 6, TILE_SIZE - 10, TILE_SIZE - 10);
      } else if (code === 'Y') {
        ctx.fillStyle = '#4a331f';
        ctx.fillRect(x + 20, y + 30, 8, 12);
        ctx.fillStyle = biome.tree;
        ctx.beginPath();
        ctx.arc(x + 24, y + 20, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (code === 'B') {
        ctx.fillStyle = biome.bush;
        ctx.beginPath();
        ctx.arc(x + 16, y + 26, 11, 0, Math.PI * 2);
        ctx.arc(x + 30, y + 24, 12, 0, Math.PI * 2);
        ctx.fill();
      } else if (code === 'D') {
        ctx.fillStyle = biome.diggable;
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.strokeStyle = '#291d12';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      } else if (code === 'W' || code === 'C') {
        ctx.fillStyle = code === 'C' ? '#cbd5e1' : '#94a3b8';
        ctx.fillRect(x + 4, y + 10, TILE_SIZE - 8, TILE_SIZE - 18);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + 8, y + 18, 10, 6);
        ctx.fillRect(x + 28, y + 18, 10, 6);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, y + 10, TILE_SIZE - 8, TILE_SIZE - 18);
      }
    }
  }

  // Draw 3x3 HQs
  drawHq(ctx, map.playerHq.x * TILE_SIZE, map.playerHq.y * TILE_SIZE, '#2563eb', '#1e3a8a');
  drawHq(ctx, map.enemyHq.x * TILE_SIZE, map.enemyHq.y * TILE_SIZE, '#dc2626', '#7f1d1d');
}

function drawHq(ctx: CanvasRenderingContext2D, x: number, y: number, roof: string, trim: string): void {
  const s = TILE_SIZE * 3;
  ctx.fillStyle = '#374151';
  ctx.fillRect(x + 8, y + 12, s - 16, s - 20);
  ctx.fillStyle = roof;
  ctx.fillRect(x + 16, y + 16, s - 32, s - 44);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 8, y + 12, s - 16, s - 20);
  ctx.fillStyle = trim;
  ctx.fillRect(x + s / 2 - 14, y + s - 32, 28, 24);
  // Radar dish
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(x + 36, y + 36, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
