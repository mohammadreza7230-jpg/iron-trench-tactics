export type ModeId = 'blitz' | 'standard' | 'attrition';
export type TowerType = 'mg' | 'artillery' | 'bunker';
export type UnitType =
  | 'rifleman'
  | 'hero'
  | 'ammo_carrier'
  | 'forklift'
  | 'concrete_mixer'
  | 'digger'
  | 'escort_t1'
  | 'escort_t2'
  | 'escort_t3'
  | 'repair'
  | 'radar';

export interface ModeConfig {
  id: ModeId;
  nameEn: string;
  nameFa: string;
  startReq: number;
  passiveReqPerSec: number;
  totalWaves: number;
  waveIntervalSec: number;
  enemyHpMult: number;
}

export const MODES: Record<ModeId, ModeConfig> = {
  blitz: { id: 'blitz', nameEn: 'BLITZ', nameFa: 'بلیتز (سریع)', startReq: 340, passiveReqPerSec: 9, totalWaves: 5, waveIntervalSec: 18, enemyHpMult: 0.9 },
  standard: { id: 'standard', nameEn: 'STANDARD', nameFa: 'استاندارد', startReq: 260, passiveReqPerSec: 6.5, totalWaves: 7, waveIntervalSec: 22, enemyHpMult: 1.0 },
  attrition: { id: 'attrition', nameEn: 'ATTRITION', nameFa: 'فرسایشی', startReq: 220, passiveReqPerSec: 5, totalWaves: 10, waveIntervalSec: 25, enemyHpMult: 1.25 }
};

export interface TowerTierSpec {
  cost: number;
  hp: number;
  damage: number;
  range: number;
  fireRate: number;
  maxAmmo: number;
  splashRadius: number;
  ignoresRock: boolean;
}

export const TOWER_CONFIGS: Record<TowerType, { nameEn: string; nameFa: string; tiers: [TowerTierSpec, TowerTierSpec, TowerTierSpec] }> = {
  mg: {
    nameEn: 'MG Tower', nameFa: 'تاور تیربار',
    tiers: [
      { cost: 90, hp: 260, damage: 14, range: 210, fireRate: 3.4, maxAmmo: 30, splashRadius: 0, ignoresRock: false },
      { cost: 110, hp: 360, damage: 21, range: 235, fireRate: 4.2, maxAmmo: 45, splashRadius: 0, ignoresRock: false },
      { cost: 150, hp: 480, damage: 30, range: 260, fireRate: 5.0, maxAmmo: 60, splashRadius: 0, ignoresRock: false }
    ]
  },
  artillery: {
    nameEn: 'Artillery', nameFa: 'توپخانه',
    tiers: [
      { cost: 135, hp: 220, damage: 52, range: 350, fireRate: 0.55, maxAmmo: 12, splashRadius: 68, ignoresRock: true },
      { cost: 150, hp: 300, damage: 75, range: 390, fireRate: 0.65, maxAmmo: 18, splashRadius: 80, ignoresRock: true },
      { cost: 190, hp: 400, damage: 105, range: 430, fireRate: 0.78, maxAmmo: 25, splashRadius: 94, ignoresRock: true }
    ]
  },
  bunker: {
    nameEn: 'Bunker', nameFa: 'سنگر بتنی',
    tiers: [
      { cost: 110, hp: 520, damage: 16, range: 180, fireRate: 2.4, maxAmmo: 40, splashRadius: 0, ignoresRock: false },
      { cost: 125, hp: 760, damage: 24, range: 200, fireRate: 2.9, maxAmmo: 60, splashRadius: 0, ignoresRock: false },
      { cost: 165, hp: 1050, damage: 34, range: 220, fireRate: 3.4, maxAmmo: 80, splashRadius: 0, ignoresRock: false }
    ]
  }
};

export interface UnitSpec {
  type: UnitType;
  queue: 'Q1' | 'Q2' | 'NONE';
  cost: number;
  buildTime: number;
  hp: number;
  speed: number;
  damage: number;
  range: number;
  fireRate: number;
  reward: number;
  maxActive?: number;
}

export const UNIT_SPECS: Record<UnitType, UnitSpec> = {
  rifleman: { type: 'rifleman', queue: 'Q1', cost: 40, buildTime: 2.2, hp: 95, speed: 62, damage: 11, range: 135, fireRate: 2.0, reward: 16 },
  hero: { type: 'hero', queue: 'NONE', cost: 0, buildTime: 0, hp: 360, speed: 78, damage: 26, range: 165, fireRate: 2.6, reward: 0 },
  ammo_carrier: { type: 'ammo_carrier', queue: 'Q2', cost: 55, buildTime: 2.6, hp: 115, speed: 74, damage: 0, range: 0, fireRate: 0, reward: 22, maxActive: 3 },
  forklift: { type: 'forklift', queue: 'Q2', cost: 70, buildTime: 3.2, hp: 180, speed: 56, damage: 0, range: 0, fireRate: 0, reward: 25, maxActive: 2 },
  concrete_mixer: { type: 'concrete_mixer', queue: 'Q2', cost: 95, buildTime: 3.8, hp: 210, speed: 48, damage: 0, range: 0, fireRate: 0, reward: 30, maxActive: 2 },
  digger: { type: 'digger', queue: 'Q2', cost: 65, buildTime: 3.0, hp: 170, speed: 54, damage: 0, range: 0, fireRate: 0, reward: 24, maxActive: 2 },
  escort_t1: { type: 'escort_t1', queue: 'Q2', cost: 60, buildTime: 2.6, hp: 140, speed: 66, damage: 13, range: 130, fireRate: 2.3, reward: 20 },
  escort_t2: { type: 'escort_t2', queue: 'Q2', cost: 90, buildTime: 3.2, hp: 230, speed: 58, damage: 15, range: 120, fireRate: 2.0, reward: 28 },
  escort_t3: { type: 'escort_t3', queue: 'Q2', cost: 135, buildTime: 4.0, hp: 380, speed: 48, damage: 22, range: 135, fireRate: 2.2, reward: 40 },
  repair: { type: 'repair', queue: 'Q2', cost: 65, buildTime: 2.8, hp: 130, speed: 68, damage: 0, range: 55, fireRate: 1.5, reward: 22, maxActive: 2 },
  radar: { type: 'radar', queue: 'Q2', cost: 75, buildTime: 3.0, hp: 120, speed: 64, damage: 0, range: 220, fireRate: 0, reward: 25, maxActive: 2 }
};
