import { ARENA_WIDTH, ARENA_HEIGHT } from '../../game.js';
import { clamp } from '../../utils/math.js';

export function movementSystem() {
  return function (world, dt) {
    const movers = world.query(['Position', 'Velocity']);
    for (const eid of movers) {
      const pos = world.getComponent(eid, 'Position');
      const vel = world.getComponent(eid, 'Velocity');
      pos.x += vel.vx * dt;
      pos.y += vel.vy * dt;

      pos.x = clamp(pos.x, 24, ARENA_WIDTH - 24);
      pos.y = clamp(pos.y, 24, ARENA_HEIGHT - 24);
    }
  };
}
