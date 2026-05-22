import { getEnemyType } from '../../content/enemies.js';
import {
  Position, Velocity, Health, AI, Collider, Projectile, Rotation, Sprite, ScoreValue, CryoEffect
} from '../components.js';
import { normalize } from '../../utils/math.js';
import { zombieSprite } from '../../render/sprite.js';

export function aiSystem(game) {
  return function (world, dt) {
    const playerPos = game.playerId >= 0
      ? world.getComponent(game.playerId, 'Position')
      : null;
    if (!playerPos) return;

    const enemies = world.query(['Position', 'AI', 'Collider']);

    for (const eid of enemies) {
      const pos = world.getComponent(eid, 'Position');
      const ai = world.getComponent(eid, 'AI');
      const col = world.getComponent(eid, 'Collider');

      const dx = playerPos.x - pos.x;
      const dy = playerPos.y - pos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const dir = normalize(dx, dy);

      let speedMult = 1;
      const cryo = world.getComponent(eid, 'CryoEffect');
      if (cryo) {
        cryo.timer -= dt;
        speedMult = cryo.slowFactor;
        if (cryo.timer <= 0) {
          world.removeComponent(eid, 'CryoEffect');
        }
      }

      ai.attackTimer = Math.max(0, ai.attackTimer - dt);

      const def = getEnemyType(ai.type);

      if (ai.type === 'exploder' && dist <= def.attackRange) {
        handleExploderDeath(world, eid, pos, def, game);
        continue;
      }

      if (dist > ai.attackRange) {
        const vel = world.getComponent(eid, 'Velocity');
        if (vel) {
          vel.vx = dir.x * ai.speed * speedMult;
          vel.vy = dir.y * ai.speed * speedMult;
        }
        const rot = world.getComponent(eid, 'Rotation');
        if (rot) rot.angle = Math.atan2(dy, dx);
      } else if (ai.attackTimer <= 0) {
        if (def.ranged) {
          spawnEnemyProjectile(world, pos, dir, def, eid);
        } else {
          applyMeleeAttack(world, eid, game);
        }
        ai.attackTimer = ai.attackCooldown;
      } else {
        const vel = world.getComponent(eid, 'Velocity');
        if (vel) {
          vel.vx *= 0.5;
          vel.vy *= 0.5;
        }
      }
    }
  };
}

function applyMeleeAttack(world, enemyEid, game) {
  if (game.playerId < 0) return;
  const ai = world.getComponent(enemyEid, 'AI');
  const playerHealth = world.getComponent(game.playerId, 'Health');
  const perks = world.getComponent(game.playerId, 'PerkModifier');
  if (!playerHealth || playerHealth.invulnTimer > 0) return;

  const dmg = Math.max(1, ai.attackDamage - (perks ? perks.armor : 0));
  playerHealth.hp -= dmg;

  const playerPos = world.getComponent(game.playerId, 'Position');
  const enemyPos = world.getComponent(enemyEid, 'Position');
  const pushDir = normalize(playerPos.x - enemyPos.x, playerPos.y - enemyPos.y);
  const playerVel = world.getComponent(game.playerId, 'Velocity');
  if (playerVel) {
    playerVel.vx = pushDir.x * 200;
    playerVel.vy = pushDir.y * 200;
  }
}

function spawnEnemyProjectile(world, pos, dir, def, ownerEid) {
  const bid = world.createEntity();
  const speed = def.projectileSpeed || 200;
  world.addComponent(bid, 'Position', new Position(pos.x + dir.x * 14, pos.y + dir.y * 14));
  world.addComponent(bid, 'Velocity', new Velocity(dir.x * speed, dir.y * speed));
  world.addComponent(bid, 'Sprite', {
    draw: null,
    width: 6,
    height: 6,
    color: '#a8c',
  });
  world.addComponent(bid, 'Collider', new Collider(4, false));
  const proj = new Projectile(def.damage, speed);
  proj.owner = 'enemy';
  world.addComponent(bid, 'Projectile', proj);
  world.addComponent(bid, 'Lifetime', { time: 3 });
}

function handleExploderDeath(world, eid, pos, def, game) {
  if (game.playerId < 0) return;
  const playerHealth = world.getComponent(game.playerId, 'Health');
  const perks = world.getComponent(game.playerId, 'PerkModifier');
  if (!playerHealth || playerHealth.invulnTimer > 0) return;

  const dmg = Math.max(1, def.explosionDamage - (perks ? perks.armor : 0));
  playerHealth.hp -= dmg;

  world.queueDestruction(eid);
  game.kills++;
  game.score += 1;
  game.waveZombiesRemaining = Math.max(0, (game.waveZombiesRemaining || 1) - 1);
}

export function spawnZombieTest(world, x, y, type = 'shambler') {
  const def = getEnemyType(type);
  const id = world.createEntity();
  world.addComponent(id, 'Position', new Position(x, y));
  world.addComponent(id, 'Velocity', new Velocity());
  world.addComponent(id, 'Rotation', new Rotation());
  world.addComponent(id, 'Health', new Health(def.hp));
  const spr = new Sprite(() => zombieSprite(type), 16, 16);
  spr.width = def.radius * 2.4;
  spr.height = def.radius * 2.4;
  world.addComponent(id, 'Sprite', spr);
  const col = new Collider(def.radius, false);
  col.knockbackFactor = def.knockbackResist;
  world.addComponent(id, 'Collider', col);
  const ai = new AI(type, def.speed);
  ai.attackDamage = def.damage;
  ai.attackRange = def.attackRange;
  ai.attackCooldown = def.attackCooldown;
  world.addComponent(id, 'AI', ai);
  return id;
}
