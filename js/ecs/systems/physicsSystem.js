import { circleCircle, circleAABB, SpatialGrid } from '../../physics/engine.js';

export function physicsSystem() {
  const grid = new SpatialGrid(64);
  const entityMap = new Map();

  return function (world, dt) {
    grid.clear();
    entityMap.clear();

    const colliders = world.query(['Position', 'Collider']);
    const entities = [];

    for (const eid of colliders) {
      const pos = world.getComponent(eid, 'Position');
      const col = world.getComponent(eid, 'Collider');
      const wall = world.getComponent(eid, 'Wall');
      const r = (col.shape === 'aabb')
        ? Math.max(col.width || 1, col.height || 1) / 2
        : col.radius;

      const entry = {
        eid,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        radius: col.radius,
        isStatic: col.isStatic,
        rest: col.rest,
        friction: col.friction,
        knockbackFactor: col.knockbackFactor,
        shape: col.shape || 'circle',
        wall,
      };

      const vel = world.getComponent(eid, 'Velocity');
      if (vel) {
        entry.vx = vel.vx;
        entry.vy = vel.vy;
      }

      entities.push(entry);
      entityMap.set(eid, entry);
      grid.insert(eid, pos.x, pos.y, r);
    }

    const checked = new Set();

    for (const a of entities) {
      const aR = a.shape === 'aabb'
        ? Math.max(a.wall.w, a.wall.h) / 2
        : a.radius;
      const nearby = grid.queryNear(a.x, a.y, aR + 80);

      for (const bEid of nearby) {
        if (bEid === a.eid) continue;
        const pairKey = a.eid < bEid ? `${a.eid}:${bEid}` : `${bEid}:${a.eid}`;
        if (checked.has(pairKey)) continue;
        checked.add(pairKey);

        const b = entityMap.get(bEid);
        if (!b) continue;

        let collision = null;

        if (a.shape === 'circle' && b.shape === 'circle') {
          collision = circleCircle(a.x, a.y, a.radius, b.x, b.y, b.radius);
        } else if (a.shape === 'circle' && b.shape === 'aabb') {
          collision = circleAABB(a.x, a.y, a.radius, b.wall.x, b.wall.y, b.wall.w, b.wall.h);
        } else if (a.shape === 'aabb' && b.shape === 'circle') {
          collision = circleAABB(b.x, b.y, b.radius, a.wall.x, a.wall.y, a.wall.w, a.wall.h);
          if (collision) {
            collision.nx = -collision.nx;
            collision.ny = -collision.ny;
          }
        }

        if (collision) {
          circleResolve(a, b, collision);
        }
      }
    }

    for (const entry of entities) {
      const vel = world.getComponent(entry.eid, 'Velocity');
      if (vel && !entry.isStatic) {
        vel.vx = entry.vx;
        vel.vy = entry.vy;
      }
    }
  };
}

function circleResolve(a, b, collision) {
  if (!collision) return;
  const { nx, ny, depth } = collision;
  if (a.isStatic && b.isStatic) return;

  if (!a.isStatic && !b.isStatic) {
    a.x -= nx * depth * 0.5;
    a.y -= ny * depth * 0.5;
    b.x += nx * depth * 0.5;
    b.y += ny * depth * 0.5;
  } else if (a.isStatic) {
    b.x += nx * depth;
    b.y += ny * depth;
  } else {
    a.x -= nx * depth;
    a.y -= ny * depth;
  }
}
