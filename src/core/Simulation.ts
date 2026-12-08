import { BiomeId } from '../data/biomes';
import { MODES, ModeId, TOWER_CONFIGS, TowerType, UNIT_SPECS, UnitType } from '../data/config';
import { MAPS, MapId } from '../data/maps';
import { TILE_SIZE } from '../data/tiles';
import { SoundEngine } from '../audio/SoundEngine';
import { GridMap } from './GridMap';
import { findPath, GridPoint } from './Pathfinder';

export type Team = 'player' | 'enemy';

export interface Unit {
  id: number;
  type: UnitType;
  team: Team;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facingLeft: boolean;
  slotOffset: number;
  path: GridPoint[];
  fireCd: number;
  animTime: number;
  state: 'IDLE' | 'MOVE' | 'ATTACK' | 'FETCH_CRATE' | 'MOVE_TO_TOWER' | 'DELIVER' | 'RETURN_TO_HQ' | 'WORK';
  carryingCrate: boolean;
  targetTowerId?: number;
  targetCrateId?: number;
  workTile?: GridPoint;
  workWetConcrete?: boolean;
  lookBackTimer: number;
  revealed: boolean;
}

export interface Tower {
  id: number;
  type: TowerType;
  gx: number;
  gy: number;
  x: number;
  y: number;
  tier: 0 | 1 | 2;
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  priorityAmmo: boolean;
  fireCd: number;
  dryFireCd: number;
  facingLeft: boolean;
  flashTimer: number;
}

export interface DroppedCrate {
  id: number;
  x: number;
  y: number;
  ammoAmount: number;
  claimedBy?: number;
}

export interface Projectile {
  x: number;
  y: number;
  tx: number;
  ty: number;
  speed: number;
  damage: number;
  splash: number;
  team: Team;
  isArtillery: boolean;
  progress: number;
  sx: number;
  sy: number;
}

export interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'spark' | 'explosion' | 'shell' | 'ring';
}

export interface QueueItem {
  type: UnitType;
  remaining: number;
  total: number;
}

export interface PromotionCard {
  id: string;
  titleEn: string;
  titleFa: string;
  descEn: string;
  descFa: string;
  apply: (sim: Simulation) => void;
}

export class Simulation {
  public map: GridMap;
  public biomeId: BiomeId;
  public modeId: ModeId;
  public mapId: MapId;
  public sound: SoundEngine;

  public units: Unit[] = [];
  public towers: Tower[] = [];
  public crates: DroppedCrate[] = [];
  public projectiles: Projectile[] = [];
  public fx: FxParticle[] = [];

  public q1: QueueItem[] = [];
  public q2: QueueItem[] = [];

  public req = 250;
  public time = 0;
  public wave = 1;
  public waveTimer = 6;
  public enemiesLeftToSpawn = 0;
  public spawnTimer = 0;

  public playerHqHp = 1500;
  public playerHqMaxHp = 1500;
  public enemyHqHp = 1500;
  public enemyHqMaxHp = 1500;

  public heroRespawnTimer = 0;
  public selectedHero = false;
  public selectedTowerId: number | null = null;

  public xp = 0;
  public level = 1;
  public xpToNext = 120;
  public pendingPromotion: PromotionCard[] | null = null;
  public dmgBonus = 1;
  public reqBonus = 1;

  public status: 'playing' | 'victory' | 'defeat' = 'playing';
  public toastMsg = '';
  public toastTimer = 0;
  public enemyDiggerTimer = 14;
  public radarAlarmTimer = 0;
  public screenShake = 0;

  private nextId = 1;

  constructor(mapId: MapId, modeId: ModeId, biomeId: BiomeId, sound: SoundEngine) {
    this.mapId = mapId;
    this.modeId = modeId;
    this.biomeId = biomeId;
    this.sound = sound;
    this.map = new GridMap(MAPS[mapId]);
    this.req = MODES[modeId].startReq;
    this.spawnHero();
  }

  public showToast(msg: string): void {
    this.toastMsg = msg;
    this.toastTimer = 2.6;
  }

  private spawnHero(): void {
    const spec = UNIT_SPECS.hero;
    this.units.push({
      id: this.nextId++,
      type: 'hero',
      team: 'player',
      x: 4.5 * TILE_SIZE,
      y: 15.5 * TILE_SIZE,
      hp: spec.hp,
      maxHp: spec.hp,
      facingLeft: false,
      slotOffset: 0,
      path: [],
      fireCd: 0,
      animTime: 0,
      state: 'IDLE',
      carryingCrate: false,
      lookBackTimer: 0,
      revealed: true
    });
  }

  public getHero(): Unit | undefined {
    return this.units.find((u) => u.type === 'hero' && u.team === 'player');
  }

  public commandHeroMove(gx: number, gy: number): boolean {
    const hero = this.getHero();
    if (!hero || !this.map.isWalkable(gx, gy)) return false;
    const sx = Math.floor(hero.x / TILE_SIZE);
    const sy = Math.floor(hero.y / TILE_SIZE);
    const path = findPath(this.map, { x: sx, y: sy }, { x: gx, y: gy });
    if (path.length > 0) {
      hero.path = path;
      hero.state = 'MOVE';
      this.sound.playUiClick();
      return true;
    }
    return false;
  }

  public enqueueUnit(type: UnitType): boolean {
    const spec = UNIT_SPECS[type];
    if (spec.queue === 'NONE') return false;
    const queue = spec.queue === 'Q1' ? this.q1 : this.q2;
    if (queue.length >= 5) return false;
    if (spec.maxActive) {
      const active = this.units.filter((u) => u.team === 'player' && u.type === type).length +
        queue.filter((q) => q.type === type).length;
      if (active >= spec.maxActive) return false;
    }
    if (this.req < spec.cost) return false;
    this.req -= spec.cost;
    queue.push({ type, remaining: spec.buildTime, total: spec.buildTime });
    this.sound.playUiClick();
    return true;
  }

  public buildTower(type: TowerType, gx: number, gy: number): 'ok' | 'invalid_pad' | 'no_req' {
    if (!this.map.isBuildable(gx, gy)) return 'invalid_pad';
    if (this.towers.some((t) => t.gx === gx && t.gy === gy)) return 'invalid_pad';
    const tier0 = TOWER_CONFIGS[type].tiers[0];
    if (this.req < tier0.cost) return 'no_req';
    this.req -= tier0.cost;
    const t: Tower = {
      id: this.nextId++,
      type,
      gx,
      gy,
      x: (gx + 0.5) * TILE_SIZE,
      y: (gy + 0.5) * TILE_SIZE,
      tier: 0,
      hp: tier0.hp,
      maxHp: tier0.hp,
      ammo: tier0.maxAmmo,
      maxAmmo: tier0.maxAmmo,
      priorityAmmo: false,
      fireCd: 0,
      dryFireCd: 0,
      facingLeft: false,
      flashTimer: 0
    };
    this.towers.push(t);
    this.selectedTowerId = t.id;
    this.sound.playUiClick();
    return 'ok';
  }

  public upgradeTower(towerId: number): boolean {
    const t = this.towers.find((x) => x.id === towerId);
    if (!t || t.tier >= 2) return false;
    const nextTier = (t.tier + 1) as 1 | 2;
    const spec = TOWER_CONFIGS[t.type].tiers[nextTier];
    if (this.req < spec.cost) return false;
    this.req -= spec.cost;
    const prevMax = t.maxAmmo;
    t.tier = nextTier;
    t.maxHp = spec.hp;
    t.hp = Math.min(t.maxHp, t.hp + 100);
    t.maxAmmo = spec.maxAmmo;
    // Do NOT freely refill empty ammo on upgrade; only add the capacity delta
    t.ammo = Math.min(t.maxAmmo, t.ammo + Math.max(0, spec.maxAmmo - prevMax));
    this.sound.playUiClick();
    return true;
  }

  public toggleTowerPriority(towerId: number): void {
    const t = this.towers.find((x) => x.id === towerId);
    if (t) {
      t.priorityAmmo = !t.priorityAmmo;
      this.sound.playUiClick();
    }
  }

  public orderEngineerWall(gx: number, gy: number, wetConcrete: boolean): 'ok' | 'quoridor' | 'no_unit' {
    if (!this.map.canPlaceWall(gx, gy)) return 'quoridor';
    const unitType: UnitType = wetConcrete ? 'concrete_mixer' : 'forklift';
    let eng = this.units.find((u) => u.team === 'player' && u.type === unitType && u.state === 'IDLE');
    if (!eng) {
      if (!this.enqueueUnit(unitType)) return 'no_unit';
      return 'ok';
    }
    const sx = Math.floor(eng.x / TILE_SIZE);
    const sy = Math.floor(eng.y / TILE_SIZE);
    eng.path = findPath(this.map, { x: sx, y: sy }, { x: gx, y: gy });
    eng.workTile = { x: gx, y: gy };
    eng.workWetConcrete = wetConcrete;
    eng.state = 'WORK';
    this.sound.playUiClick();
    return 'ok';
  }

  public orderDig(gx: number, gy: number): boolean {
    if (this.map.get(gx, gy) !== 'D') return false;
    const digger = this.units.find((u) => u.team === 'player' && u.type === 'digger');
    if (!digger) {
      this.enqueueUnit('digger');
      return false;
    }
    digger.workTile = { x: gx, y: gy };
    digger.state = 'WORK';
    this.sound.playUiClick();
    return true;
  }

  private spawnUnit(type: UnitType, team: Team, laneBias = 0): void {
    const spec = UNIT_SPECS[type];
    const isPlayer = team === 'player';
    const sx = isPlayer ? 4 : 25;
    const sy = isPlayer ? 15 : 2;
    const slotOffset = ((this.nextId % 3) - 1) * 11;
    const hpMult = isPlayer ? 1 : MODES[this.modeId].enemyHpMult;
    const u: Unit = {
      id: this.nextId++,
      type,
      team,
      x: (sx + 0.5) * TILE_SIZE,
      y: (sy + 0.5) * TILE_SIZE + slotOffset,
      hp: Math.round(spec.hp * hpMult),
      maxHp: Math.round(spec.hp * hpMult),
      facingLeft: !isPlayer,
      slotOffset,
      path: [],
      fireCd: 0,
      animTime: Math.random() * 5,
      state: 'IDLE',
      carryingCrate: false,
      lookBackTimer: 0,
      revealed: isPlayer
    };
    if (type === 'rifleman' || type.startsWith('escort')) {
      const goal = isPlayer ? { x: 27, y: 2 } : { x: 2, y: 15 };
      u.path = findPath(this.map, { x: sx, y: sy }, goal, laneBias);
      u.state = 'MOVE';
    }
    this.units.push(u);
  }

  private triggerPromotion(): void {
    this.pendingPromotion = [
      {
        id: 'dmg',
        titleEn: 'Heavy Ordnance',
        titleFa: 'مهمات سنگین',
        descEn: '+20% damage for all units & towers',
        descFa: '+۲۰٪ آسیب برای تمام نیروها و تاورها',
        apply: (s) => { s.dmgBonus += 0.2; }
      },
      {
        id: 'req',
        titleEn: 'Supply Drop',
        titleFa: 'تدارکات فوری',
        descEn: '+140 REQ immediately & +15% income',
        descFa: '+۱۴۰ منابع فوری و +۱۵٪ درآمد',
        apply: (s) => { s.req += 140; s.reqBonus += 0.15; }
      },
      {
        id: 'repair',
        titleEn: 'Field Engineering',
        titleFa: 'مهندسی رزمی',
        descEn: 'Repair HQ +300 HP & heal all towers',
        descFa: 'تعمیر ۳۰۰ جان مقر و تمام تاورها',
        apply: (s) => {
          s.playerHqHp = Math.min(s.playerHqMaxHp, s.playerHqHp + 300);
          s.towers.forEach((t) => { t.hp = t.maxHp; });
        }
      }
    ];
  }

  public pickPromotion(cardId: string): void {
    if (!this.pendingPromotion) return;
    const card = this.pendingPromotion.find((c) => c.id === cardId);
    if (card) card.apply(this);
    this.pendingPromotion = null;
    this.sound.playUiClick();
  }

  public step(dt: number): void {
    if (this.status !== 'playing') return;
    if (this.pendingPromotion) dt *= 0.12; // slow-motion during tactical promotion

    this.time += dt;
    if (this.toastTimer > 0) this.toastTimer -= dt;
    if (this.radarAlarmTimer > 0) this.radarAlarmTimer -= dt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 18);

    const mode = MODES[this.modeId];
    this.req += mode.passiveReqPerSec * this.reqBonus * dt;
    this.map.updateWalls(dt);

    // Process queues Q1 & Q2
    this.stepQueue(this.q1, dt);
    this.stepQueue(this.q2, dt);

    // Hero respawn
    if (!this.getHero()) {
      this.heroRespawnTimer -= dt;
      if (this.heroRespawnTimer <= 0) this.spawnHero();
    }

    // Waves
    if (this.enemiesLeftToSpawn > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const bias = (this.enemiesLeftToSpawn % 3) - 1; // -1 upper, 0 mid, +1 lower
        this.spawnUnit('rifleman', 'enemy', bias);
        this.enemiesLeftToSpawn--;
        this.spawnTimer = 1.35;
      }
    } else if (this.wave <= mode.totalWaves) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.enemiesLeftToSpawn = 4 + this.wave * 2;
        this.spawnTimer = 0.2;
        this.wave++;
        this.waveTimer = mode.waveIntervalSec;
      }
    } else if (!this.units.some((u) => u.team === 'enemy')) {
      this.status = 'victory';
      return;
    }

    // Enemy digger on Excavation map so game never softlocks
    if (this.map.isExcavation && !this.map.hasPathBetweenHqs()) {
      this.enemyDiggerTimer -= dt;
      if (this.enemyDiggerTimer <= 0) {
        this.enemyDiggerTimer = 6;
        // Dig one tile closer to player HQ from enemy side
        for (let x = 24; x >= 5; x--) {
          if (this.map.get(x, 8) === 'D') {
            this.map.digTile(x, 8);
            break;
          }
        }
      }
    }

    this.stepTowers(dt);
    this.stepUnits(dt);
    this.stepProjectiles(dt);
    this.stepFx(dt);

    if (this.enemyHqHp <= 0) this.status = 'victory';
    if (this.playerHqHp <= 0) this.status = 'defeat';
  }

  private stepQueue(q: QueueItem[], dt: number): void {
    if (q.length === 0) return;
    q[0].remaining -= dt;
    if (q[0].remaining <= 0) {
      const done = q.shift()!;
      this.spawnUnit(done.type, 'player', 0);
    }
  }

  private stepTowers(dt: number): void {
    for (const t of this.towers) {
      if (t.fireCd > 0) t.fireCd -= dt;
      if (t.dryFireCd > 0) t.dryFireCd -= dt;
      if (t.flashTimer > 0) t.flashTimer -= dt;

      const spec = TOWER_CONFIGS[t.type].tiers[t.tier];
      const target = this.findNearestEnemy(t.x, t.y, spec.range, true);
      if (!target) continue;

      t.facingLeft = target.x < t.x;
      if (t.ammo <= 0) {
        if (t.dryFireCd <= 0) {
          this.sound.playDryFire();
          t.dryFireCd = 1.5; // throttled dry-fire click
        }
        continue;
      }

      if (t.fireCd <= 0) {
        t.ammo = Math.max(0, t.ammo - 1);
        t.fireCd = 1 / spec.fireRate;
        t.flashTimer = 0.08;
        this.sound.playShot(t.type === 'artillery');
        this.projectiles.push({
          x: t.x,
          y: t.y - 8,
          sx: t.x,
          sy: t.y - 8,
          tx: target.x,
          ty: target.y,
          speed: t.type === 'artillery' ? 280 : 540,
          damage: spec.damage * this.dmgBonus,
          splash: spec.splashRadius,
          team: 'player',
          isArtillery: t.type === 'artillery',
          progress: 0
        });
      }
    }
    this.towers = this.towers.filter((t) => t.hp > 0);
  }

  private stepUnits(dt: number): void {
    const radars = this.units.filter((u) => u.team === 'player' && u.type === 'radar');

    for (const u of this.units) {
      u.animTime += dt;
      if (u.fireCd > 0) u.fireCd -= dt;
      if (u.lookBackTimer > 0) u.lookBackTimer -= dt;

      // Bush concealment & radar reveal
      if (u.team === 'enemy') {
        const gx = Math.floor(u.x / TILE_SIZE);
        const gy = Math.floor(u.y / TILE_SIZE);
        const inBush = this.map.get(gx, gy) === 'B';
        const nearRadar = radars.some((r) => Math.hypot(r.x - u.x, r.y - u.y) <= 220);
        u.revealed = !inBush || nearRadar;
        if (inBush && nearRadar && this.radarAlarmTimer <= 0) {
          this.radarAlarmTimer = 3.5;
          this.sound.playAlarm();
        }
      }

      if (u.type === 'ammo_carrier') {
        this.stepAmmoCarrier(u, dt);
        continue;
      }
      if (u.type === 'repair') {
        this.stepRepairAgent(u, dt);
        continue;
      }
      if (u.type === 'forklift' || u.type === 'concrete_mixer' || u.type === 'digger') {
        this.stepEngineer(u, dt);
        continue;
      }

      const spec = UNIT_SPECS[u.type];
      const enemyTarget = u.team === 'player'
        ? this.findNearestEnemy(u.x, u.y, spec.range, true)
        : this.findNearestPlayerTarget(u.x, u.y, spec.range);

      // Attack HQ if close
      const targetHqX = u.team === 'player' ? 27.5 * TILE_SIZE : 2.5 * TILE_SIZE;
      const targetHqY = u.team === 'player' ? 2.5 * TILE_SIZE : 15.5 * TILE_SIZE;
      const distHq = Math.hypot(targetHqX - u.x, targetHqY - u.y);

      if (spec.damage > 0 && (enemyTarget || distHq <= spec.range + 40)) {
        u.state = 'ATTACK';
        const tx = enemyTarget ? enemyTarget.x : targetHqX;
        const ty = enemyTarget ? enemyTarget.y : targetHqY;
        u.facingLeft = tx < u.x;
        if (u.fireCd <= 0) {
          u.fireCd = 1 / spec.fireRate;
          this.sound.playShot(false);
          if (enemyTarget) {
            this.projectiles.push({
              x: u.x, y: u.y - 6, sx: u.x, sy: u.y - 6, tx, ty,
              speed: 480, damage: spec.damage * (u.team === 'player' ? this.dmgBonus : 1),
              splash: 0, team: u.team, isArtillery: false, progress: 0
            });
          } else {
            if (u.team === 'player') this.enemyHqHp = Math.max(0, this.enemyHqHp - spec.damage * this.dmgBonus);
            else this.playerHqHp = Math.max(0, this.playerHqHp - spec.damage);
          }
        }
      } else {
        this.followPath(u, spec.speed, dt);
      }
    }

    // Handle deaths
    const alive: Unit[] = [];
    for (const u of this.units) {
      if (u.hp > 0) {
        alive.push(u);
      } else {
        this.spawnExplosion(u.x, u.y, 16);
        if (u.team === 'enemy') {
          this.req += UNIT_SPECS[u.type].reward * this.reqBonus;
          this.xp += 24;
          if (this.xp >= this.xpToNext) {
            this.xp -= this.xpToNext;
            this.level++;
            this.xpToNext = Math.round(this.xpToNext * 1.45);
            this.triggerPromotion();
          }
        } else if (u.type === 'hero') {
          this.heroRespawnTimer = 15;
          this.selectedHero = false;
        } else if (u.type === 'ammo_carrier' && u.carryingCrate) {
          this.crates.push({ id: this.nextId++, x: u.x, y: u.y, ammoAmount: 35 });
        }
      }
    }
    this.units = alive;
  }

  private stepAmmoCarrier(u: Unit, dt: number): void {
    const speed = UNIT_SPECS.ammo_carrier.speed;
    const hqX = 3.5 * TILE_SIZE;
    const hqY = 15.5 * TILE_SIZE;

    if (u.state === 'IDLE') {
      // Check dropped crates first
      const freeCrate = this.crates.find((c) => !c.claimedBy);
      const needy = this.findNeedyTower();
      if (!needy) return;
      u.targetTowerId = needy.id;
      if (freeCrate) {
        freeCrate.claimedBy = u.id;
        u.targetCrateId = freeCrate.id;
        u.state = 'FETCH_CRATE';
      } else {
        u.state = 'FETCH_CRATE';
      }
    }

    if (u.state === 'FETCH_CRATE') {
      const crate = u.targetCrateId ? this.crates.find((c) => c.id === u.targetCrateId) : undefined;
      const gx = crate ? crate.x : hqX;
      const gy = crate ? crate.y : hqY;
      if (this.moveToward(u, gx, gy, speed, dt) < 16) {
        if (crate) this.crates = this.crates.filter((c) => c.id !== crate.id);
        u.targetCrateId = undefined;
        u.carryingCrate = true;
        u.state = 'MOVE_TO_TOWER';
      }
    } else if (u.state === 'MOVE_TO_TOWER') {
      const tower = this.towers.find((t) => t.id === u.targetTowerId) || this.findNeedyTower();
      if (!tower) {
        u.state = 'RETURN_TO_HQ';
        return;
      }
      u.targetTowerId = tower.id;
      if (this.moveToward(u, tower.x, tower.y, speed, dt) < 38) {
        tower.ammo = tower.maxAmmo;
        u.carryingCrate = false;
        u.targetTowerId = undefined;
        u.state = 'RETURN_TO_HQ';
        this.sound.playUiClick();
      }
    } else if (u.state === 'RETURN_TO_HQ') {
      if (this.moveToward(u, hqX, hqY, speed, dt) < 20) {
        u.state = 'IDLE';
      }
    }
  }

  private stepRepairAgent(u: Unit, dt: number): void {
    const damaged = this.towers.find((t) => t.hp < t.maxHp);
    if (!damaged) {
      u.state = 'IDLE';
      return;
    }
    if (this.moveToward(u, damaged.x, damaged.y, UNIT_SPECS.repair.speed, dt) < 40) {
      u.state = 'WORK';
      damaged.hp = Math.min(damaged.maxHp, damaged.hp + 38 * dt);
    }
  }

  private stepEngineer(u: Unit, dt: number): void {
    if (u.state !== 'WORK' || !u.workTile) return;
    const tx = (u.workTile.x + 0.5) * TILE_SIZE;
    const ty = (u.workTile.y + 0.5) * TILE_SIZE;
    if (this.moveToward(u, tx, ty, UNIT_SPECS[u.type].speed, dt) < 26) {
      if (u.type === 'digger') {
        this.map.digTile(u.workTile.x, u.workTile.y);
      } else {
        this.map.placeWall(u.workTile.x, u.workTile.y, Boolean(u.workWetConcrete));
      }
      u.workTile = undefined;
      u.state = 'IDLE';
      this.sound.playUiClick();
    }
  }

  private findNeedyTower(): Tower | undefined {
    const candidates = this.towers.filter((t) => t.ammo < t.maxAmmo * 0.75);
    if (candidates.length === 0) return undefined;
    candidates.sort((a, b) => {
      if (a.priorityAmmo !== b.priorityAmmo) return a.priorityAmmo ? -1 : 1;
      return (a.ammo / a.maxAmmo) - (b.ammo / b.maxAmmo);
    });
    return candidates[0];
  }

  private followPath(u: Unit, speed: number, dt: number): void {
    if (u.path.length === 0) {
      if (u.type !== 'hero') {
        const sx = Math.floor(u.x / TILE_SIZE);
        const sy = Math.floor(u.y / TILE_SIZE);
        const goal = u.team === 'player' ? { x: 27, y: 2 } : { x: 2, y: 15 };
        u.path = findPath(this.map, { x: sx, y: sy }, goal);
      } else {
        u.state = 'IDLE';
      }
      return;
    }
    const next = u.path[0];
    const tx = (next.x + 0.5) * TILE_SIZE + u.slotOffset * 0.4;
    const ty = (next.y + 0.5) * TILE_SIZE + u.slotOffset * 0.4;
    if (this.moveToward(u, tx, ty, speed, dt) < 10) {
      u.path.shift();
    }
  }

  private moveToward(u: Unit, tx: number, ty: number, speed: number, dt: number): number {
    const dx = tx - u.x;
    const dy = ty - u.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 1) {
      const step = Math.min(dist, speed * dt);
      u.x += (dx / dist) * step;
      u.y += (dy / dist) * step;
      u.facingLeft = dx < -1;
    }
    return dist;
  }

  private findNearestEnemy(x: number, y: number, range: number, requireRevealed: boolean): Unit | undefined {
    let best: Unit | undefined;
    let bestD = range;
    for (const u of this.units) {
      if (u.team !== 'enemy' || u.hp <= 0) continue;
      if (requireRevealed && !u.revealed) continue;
      const d = Math.hypot(u.x - x, u.y - y);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  private findNearestPlayerTarget(x: number, y: number, range: number): { x: number; y: number; unit?: Unit; tower?: Tower } | undefined {
    let bestD = range;
    let res: { x: number; y: number; unit?: Unit; tower?: Tower } | undefined;
    for (const u of this.units) {
      if (u.team !== 'player' || u.hp <= 0) continue;
      const d = Math.hypot(u.x - x, u.y - y);
      if (d < bestD) { bestD = d; res = { x: u.x, y: u.y, unit: u }; }
    }
    for (const t of this.towers) {
      if (t.hp <= 0) continue;
      const d = Math.hypot(t.x - x, t.y - y);
      if (d < bestD) { bestD = d; res = { x: t.x, y: t.y, tower: t }; }
    }
    return res;
  }

  private stepProjectiles(dt: number): void {
    const remaining: Projectile[] = [];
    for (const p of this.projectiles) {
      const totalDist = Math.max(1, Math.hypot(p.tx - p.sx, p.ty - p.sy));
      p.progress += (p.speed * dt) / totalDist;
      p.x = p.sx + (p.tx - p.sx) * Math.min(1, p.progress);
      p.y = p.sy + (p.ty - p.sy) * Math.min(1, p.progress) - (p.isArtillery ? Math.sin(Math.min(1, p.progress) * Math.PI) * 48 : 0);

      if (p.progress >= 1) {
        if (p.splash > 0) {
          this.spawnExplosion(p.tx, p.ty, p.splash * 0.5);
          this.sound.playExplosion();
          this.screenShake = 5;
          for (const u of this.units) {
            if (u.team !== p.team && Math.hypot(u.x - p.tx, u.y - p.ty) <= p.splash) {
              u.hp -= p.damage;
            }
          }
        } else {
          // Direct hit nearest opposing entity
          for (const u of this.units) {
            if (u.team !== p.team && Math.hypot(u.x - p.tx, u.y - p.ty) <= 26) {
              u.hp -= p.damage;
              u.lookBackTimer = 0.25;
              break;
            }
          }
          if (p.team === 'enemy') {
            for (const t of this.towers) {
              if (Math.hypot(t.x - p.tx, t.y - p.ty) <= 30) {
                t.hp -= p.damage;
                break;
              }
            }
          }
        }
      } else {
        remaining.push(p);
      }
    }
    this.projectiles = remaining;
  }

  private spawnExplosion(x: number, y: number, radius: number): void {
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const spd = 25 + Math.random() * 55;
      this.fx.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0.32, maxLife: 0.32,
        color: i % 2 === 0 ? '#fbbf24' : '#f97316',
        size: Math.max(4, radius * 0.3),
        kind: 'explosion'
      });
    }
  }

  private stepFx(dt: number): void {
    for (const f of this.fx) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt;
    }
    this.fx = this.fx.filter((f) => f.life > 0);
  }
}
