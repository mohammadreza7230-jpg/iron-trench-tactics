import { COLS, ROWS, TILE_RULES, TileCode } from '../data/tiles';
import { MapDefinition } from '../data/maps';

export interface WallState {
  gx: number;
  gy: number;
  hp: number;
  maxHp: number;
  isWetConcrete: boolean;
  dryTimer: number;
}

export class GridMap {
  public cells: TileCode[][] = [];
  public walls: Map<string, WallState> = new Map();
  public isExcavation = false;
  public readonly enemyHq = { x: 26, y: 1, w: 3, h: 3 };
  public readonly playerHq = { x: 1, y: 14, w: 3, h: 3 };

  constructor(def: MapDefinition) {
    this.isExcavation = Boolean(def.isExcavation);
    this.cells = def.rows.map((row) => row.split('') as TileCode[]);
    this.validateMap();
  }

  public key(gx: number, gy: number): string {
    return `${gx},${gy}`;
  }

  public inBounds(gx: number, gy: number): boolean {
    return gx >= 0 && gy >= 0 && gx < COLS && gy < ROWS;
  }

  public get(gx: number, gy: number): TileCode {
    if (!this.inBounds(gx, gy)) return '#';
    return this.cells[gy][gx];
  }

  public set(gx: number, gy: number, code: TileCode): void {
    if (!this.inBounds(gx, gy)) return;
    this.cells[gy][gx] = code;
  }

  public isWalkable(gx: number, gy: number): boolean {
    return TILE_RULES[this.get(gx, gy)].walkable;
  }

  public isBuildable(gx: number, gy: number): boolean {
    return TILE_RULES[this.get(gx, gy)].buildable;
  }

  public validateMap(): void {
    if (this.cells.length !== ROWS) throw new Error(`Expected ${ROWS} rows`);
    for (const r of this.cells) {
      if (r.length !== COLS) throw new Error(`Expected ${COLS} cols`);
    }
  }

  public hasPathBetweenHqs(blockedKey?: string): boolean {
    const start: [number, number] = [2, 15];
    const goal: [number, number] = [27, 2];
    const q: [number, number][] = [start];
    const seen = new Set<string>([this.key(start[0], start[1])]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (q.length > 0) {
      const [x, y] = q.shift()!;
      if (x === goal[0] && y === goal[1]) return true;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (!this.inBounds(nx, ny)) continue;
        const k = this.key(nx, ny);
        if (seen.has(k) || k === blockedKey) continue;
        if (!this.isWalkable(nx, ny)) continue;
        seen.add(k);
        q.push([nx, ny]);
      }
    }
    return false;
  }

  public canPlaceWall(gx: number, gy: number): boolean {
    if (this.get(gx, gy) !== '.') return false;
    if (this.isExcavation) return true;
    return this.hasPathBetweenHqs(this.key(gx, gy));
  }

  public placeWall(gx: number, gy: number, wetConcrete: boolean): boolean {
    if (!this.canPlaceWall(gx, gy)) return false;
    this.set(gx, gy, wetConcrete ? 'C' : 'W');
    this.walls.set(this.key(gx, gy), {
      gx,
      gy,
      hp: wetConcrete ? 120 : 280,
      maxHp: wetConcrete ? 120 : 280,
      isWetConcrete: wetConcrete,
      dryTimer: wetConcrete ? 8 : 0
    });
    return true;
  }

  public digTile(gx: number, gy: number): boolean {
    if (this.get(gx, gy) !== 'D') return false;
    this.set(gx, gy, '.');
    return true;
  }

  public updateWalls(dt: number): void {
    for (const [k, w] of this.walls.entries()) {
      if (w.isWetConcrete) {
        w.dryTimer -= dt;
        if (w.dryTimer <= 0) {
          w.isWetConcrete = false;
          w.maxHp = 560;
          w.hp = 560;
          this.set(w.gx, w.gy, 'W');
        }
      }
      if (w.hp <= 0) {
        this.walls.delete(k);
        this.set(w.gx, w.gy, '.');
      }
    }
  }
}
