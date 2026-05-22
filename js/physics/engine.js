import { clamp } from '../utils/math.js';

export function circleCircle(x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const sumR = r1 + r2;
  if (dist >= sumR) return null;
  const depth = sumR - dist;
  const nx = dist > 0 ? dx / dist : 1;
  const ny = dist > 0 ? dy / dist : 0;
  return { nx, ny, depth };
}

export function circleAABB(cx, cy, r, bx, by, bw, bh) {
  const closestX = clamp(cx, bx, bx + bw);
  const closestY = clamp(cy, by, by + bh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist >= r) return null;
  const depth = r - dist;
  const nx = dist > 0 ? dx / dist : 0;
  const ny = dist > 0 ? dy / dist : -1;
  return { nx, ny, depth };
}

export function resolveCollision(a, b, collision) {
  if (!collision) return;
  const { nx, ny, depth } = collision;

  const aStatic = a.isStatic;
  const bStatic = b.isStatic;

  if (aStatic && bStatic) return;

  if (!aStatic && !bStatic) {
    a.x -= nx * depth * 0.5;
    a.y -= ny * depth * 0.5;
    b.x += nx * depth * 0.5;
    b.y += ny * depth * 0.5;
  } else if (aStatic) {
    b.x += nx * depth;
    b.y += ny * depth;
  } else {
    a.x -= nx * depth;
    a.y -= ny * depth;
  }

  const relVx = (a.vx || 0) - (b.vx || 0);
  const relVy = (a.vy || 0) - (b.vy || 0);
  const relDot = relVx * nx + relVy * ny;

  if (relDot > 0) return;

  const rest = Math.min(a.rest || 0, b.rest || 0);
  const j = -(1 + rest) * relDot;

  if (!aStatic) {
    a.vx += j * nx * (a.knockbackFactor || 1);
    a.vy += j * ny * (a.knockbackFactor || 1);
  }
  if (!bStatic) {
    b.vx -= j * nx * (b.knockbackFactor || 1);
    b.vy -= j * ny * (b.knockbackFactor || 1);
  }
}

export class SpatialGrid {
  constructor(cellSize = 64) {
    this.cellSize = cellSize;
    this.cells = new Map();
  }

  clear() {
    this.cells.clear();
  }

  _key(cx, cy) {
    return cx + ',' + cy;
  }

  _cellCoords(x, y) {
    return [Math.floor(x / this.cellSize), Math.floor(y / this.cellSize)];
  }

  insert(id, x, y, radius) {
    const [minCx, minCy] = this._cellCoords(x - radius, y - radius);
    const [maxCx, maxCy] = this._cellCoords(x + radius, y + radius);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = this._key(cx, cy);
        if (!this.cells.has(key)) this.cells.set(key, new Set());
        this.cells.get(key).add(id);
      }
    }
  }

  queryNear(x, y, radius) {
    const result = new Set();
    const [minCx, minCy] = this._cellCoords(x - radius, y - radius);
    const [maxCx, maxCy] = this._cellCoords(x + radius, y + radius);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const cell = this.cells.get(this._key(cx, cy));
        if (cell) {
          for (const id of cell) result.add(id);
        }
      }
    }
    return result;
  }
}
