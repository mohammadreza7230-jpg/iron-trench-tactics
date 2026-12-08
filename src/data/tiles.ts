export type TileCode = '.' | ',' | 'T' | '#' | '~' | 'Y' | 'B' | 'D' | 'W' | 'C' | '1' | '2';

export interface TileRule {
  id: string;
  code: TileCode;
  walkable: boolean;
  cost: number;
  blocksProjectile: boolean;
  blocksLOS: boolean;
  buildable: boolean;
  concealment: number;
  diggable: boolean;
  destructible: boolean;
}

export const COLS = 30;
export const ROWS = 18;
export const TILE_SIZE = 48;
export const BOARD_W = COLS * TILE_SIZE; // 1440
export const BOARD_H = ROWS * TILE_SIZE; // 864

export const TILE_RULES: Record<TileCode, TileRule> = {
  '.': { id: 'PATH', code: '.', walkable: true, cost: 1, blocksProjectile: false, blocksLOS: false, buildable: false, concealment: 0, diggable: false, destructible: false },
  ',': { id: 'HIGH_GROUND', code: ',', walkable: false, cost: 999, blocksProjectile: false, blocksLOS: false, buildable: false, concealment: 0, diggable: false, destructible: false },
  'T': { id: 'TOWER_PAD', code: 'T', walkable: false, cost: 999, blocksProjectile: false, blocksLOS: false, buildable: true, concealment: 0, diggable: false, destructible: false },
  '#': { id: 'ROCK', code: '#', walkable: false, cost: 999, blocksProjectile: true, blocksLOS: true, buildable: false, concealment: 0, diggable: false, destructible: false },
  '~': { id: 'WATER', code: '~', walkable: false, cost: 999, blocksProjectile: false, blocksLOS: false, buildable: false, concealment: 0, diggable: false, destructible: false },
  'Y': { id: 'TREE', code: 'Y', walkable: false, cost: 999, blocksProjectile: false, blocksLOS: true, buildable: false, concealment: 0, diggable: false, destructible: false },
  'B': { id: 'BUSH', code: 'B', walkable: true, cost: 1.6, blocksProjectile: false, blocksLOS: false, buildable: false, concealment: 0.65, diggable: false, destructible: false },
  'D': { id: 'DIGGABLE', code: 'D', walkable: false, cost: 999, blocksProjectile: false, blocksLOS: false, buildable: false, concealment: 0, diggable: true, destructible: false },
  'W': { id: 'WALL', code: 'W', walkable: false, cost: 999, blocksProjectile: true, blocksLOS: true, buildable: false, concealment: 0, diggable: false, destructible: true },
  'C': { id: 'WET_CONCRETE', code: 'C', walkable: false, cost: 999, blocksProjectile: false, blocksLOS: false, buildable: false, concealment: 0, diggable: false, destructible: true },
  '1': { id: 'ENEMY_HQ', code: '1', walkable: true, cost: 1, blocksProjectile: false, blocksLOS: false, buildable: false, concealment: 0, diggable: false, destructible: true },
  '2': { id: 'PLAYER_HQ', code: '2', walkable: true, cost: 1, blocksProjectile: false, blocksLOS: false, buildable: false, concealment: 0, diggable: false, destructible: true }
};
