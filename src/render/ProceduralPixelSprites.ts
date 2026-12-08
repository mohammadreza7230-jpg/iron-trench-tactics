import { Tower, Unit } from '../core/Simulation';

// Chunky 16-bit Metal Slug style procedural pixel renderer with 2-way horizontal flip
export function drawUnitSprite(ctx: CanvasRenderingContext2D, u: Unit): void {
  const bounce = u.state === 'MOVE' || u.state === 'FETCH_CRATE' || u.state === 'MOVE_TO_TOWER'
    ? Math.abs(Math.sin(u.animTime * 11)) * 4
    : 0;

  ctx.save();
  ctx.translate(u.x, u.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (u.facingLeft) ctx.scale(-1, 1);

  const primary = u.team === 'player' ? '#2563eb' : '#dc2626';
  const uniform = u.team === 'player' ? '#4d7c0f' : '#374151';
  const isVehicle = u.type === 'forklift' || u.type === 'concrete_mixer' || u.type === 'digger';

  if (isVehicle) {
    // Chunky squashed Metal Slug vehicle
    ctx.fillStyle = uniform;
    ctx.fillRect(-16, -10 - bounce * 0.5, 32, 18);
    ctx.fillStyle = primary;
    ctx.fillRect(-8, -18 - bounce * 0.5, 16, 10);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-16, 2 - bounce * 0.5, 32, 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, -10 - bounce * 0.5, 32, 18);
    // Chunky wheels
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-10, 10, 6, 0, Math.PI * 2);
    ctx.arc(10, 10, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Chunky 1:2.5 chibi-gritty soldier
    // Boots
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-7, 5 - bounce * 0.4, 6, 6);
    ctx.fillRect(2, 5 + bounce * 0.4, 6, 6);
    // Torso
    ctx.fillStyle = uniform;
    ctx.fillRect(-8, -6 - bounce, 16, 12);
    ctx.fillStyle = primary;
    ctx.fillRect(-8, -6 - bounce, 16, 6);
    // Big helmet / head
    ctx.fillStyle = '#f5cfa0';
    ctx.fillRect(-6, -14 - bounce, 12, 9);
    ctx.fillStyle = primary;
    ctx.fillRect(-9, -20 - bounce, 18, 8);
    if (u.type === 'hero') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-4, -22 - bounce, 8, 4);
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-8, -6 - bounce, 16, 12);

    // Weapon / Role gear
    if (u.type === 'ammo_carrier' && u.carryingCrate) {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-10, -28 - bounce, 20, 12);
      ctx.strokeRect(-10, -28 - bounce, 20, 12);
    } else if (u.type === 'radar') {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(-12, -14 - bounce, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (u.type === 'escort_t2' || u.type === 'escort_t3') {
      ctx.fillStyle = primary;
      ctx.fillRect(6, -12 - bounce, 8, 22);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(6, -4 - bounce, 8, 5);
      ctx.strokeRect(6, -12 - bounce, 8, 22);
    } else if (u.type !== 'ammo_carrier' && u.type !== 'repair') {
      // Oversized gun
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(4, -5 - bounce, 15, 5);
    }
  }

  ctx.restore();

  // HP bar
  const ratio = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = '#111827';
  ctx.fillRect(u.x - 12, u.y - 28, 24, 4);
  ctx.fillStyle = u.team === 'player' ? '#22c55e' : '#ef4444';
  ctx.fillRect(u.x - 12, u.y - 28, 24 * ratio, 4);
}

export function drawTowerSprite(ctx: CanvasRenderingContext2D, t: Tower): void {
  ctx.save();
  ctx.translate(t.x, t.y);
  // Base
  ctx.fillStyle = t.type === 'bunker' ? '#64748b' : '#4b5563';
  ctx.fillRect(-18, -14, 36, 28);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-18, -14, 36, 28);

  // Tier accent
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(-14, -18, 28, 12);
  if (t.tier >= 2) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-14, -18, 28, 4);
  }

  // Barrel
  ctx.save();
  if (t.facingLeft) ctx.scale(-1, 1);
  ctx.fillStyle = '#1f2937';
  if (t.type === 'artillery') {
    ctx.fillRect(2, -16, 22, 9);
  } else {
    ctx.fillRect(4, -12, 18, 5);
    if (t.tier >= 1) ctx.fillRect(4, -5, 18, 4);
  }
  if (t.flashTimer > 0) {
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(24, -10, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Empty ammo icon
  if (t.ammo <= 0) {
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!0', 0, -24);
  }
  ctx.restore();

  // HP & Ammo mini bars
  ctx.fillStyle = '#111827';
  ctx.fillRect(t.x - 16, t.y - 24, 32, 4);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(t.x - 16, t.y - 24, 32 * (t.hp / t.maxHp), 4);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(t.x - 16, t.y - 19, 32 * (t.ammo / t.maxAmmo), 3);
}
