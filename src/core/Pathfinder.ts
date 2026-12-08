import { COLS, ROWS, TILE_RULES } from '../data/tiles';
import { GridMap } from './GridMap';

export interface GridPoint {
  x: number;
  y: number;
}

export function findPath(
  map: GridMap,
  start: GridPoint,
  goal: GridPoint,
  laneBias = 0
): GridPoint[] {
  const key = (x: number, y: number) => `${x},${y}`;
  const open: { x: number; y: number; g: number; f: number }[] = [
    { x: start.x, y: start.y, g: 0, f: Math.abs(goal.x - start.x) + Math.abs(goal.y - start.y) }
  ];
  const cameFrom = new Map<string, GridPoint>();
  const gScore = new Map<string, number>([[key(start.x, start.y), 0]]);
  const closed = new Set<string>();
  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.41], [-1, 1, 1.41], [1, -1, 1.41], [-1, -1, 1.41]
  ];

  let iter = 0;
  while (open.length > 0 && iter < 1500) {
    iter++;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];
    if (cur.x === goal.x && cur.y === goal.y) {
      const path: GridPoint[] = [];
      let p: GridPoint | undefined = { x: cur.x, y: cur.y };
      while (p) {
        path.push(p);
        p = cameFrom.get(key(p.x, p.y));
      }
      return path.reverse();
    }
    const ck = key(cur.x, cur.y);
    if (closed.has(ck)) continue;
    closed.add(ck);

    for (const [dx, dy, stepCost] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (!map.isWalkable(nx, ny)) continue;
      // Prevent corner cutting
      if (dx !== 0 && dy !== 0) {
        if (!map.isWalkable(cur.x + dx, cur.y) || !map.isWalkable(cur.x, cur.y + dy)) continue;
      }
      const nk = key(nx, ny);
      if (closed.has(nk)) continue;
      const tileCost = TILE_RULES[map.get(nx, ny)].cost;
      // Lane bias gently distributes enemies across upper/mid/lower corridors
      const biasPenalty = laneBias !== 0 ? Math.abs(ny - (laneBias > 0 ? 15 : 2)) * 0.14 : 0;
      const ng = cur.g + stepCost * tileCost + biasPenalty;
      if (ng < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, { x: cur.x, y: cur.y });
        gScore.set(nk, ng);
        const h = Math.abs(goal.x - nx) + Math.abs(goal.y - ny);
        open.push({ x: nx, y: ny, g: ng, f: ng + h });
      }
    }
  }
  return [];
}
