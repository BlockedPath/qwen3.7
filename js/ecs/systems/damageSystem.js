import { circleCircle } from '../../physics/engine.js';
import {
  Position, Pickup, Health, Projectile, Collider, Velocity, ScoreValue, CryoEffect, WeaponDrop
} from '../components.js';
import { emitBlood, emitExplosion } from '../../render/particles.js';
import { playHitSound, playExplosionSound } from '../../audio/audio.js';
import { getEnemyType } from '../../content/enemies.js';
import { rollEnemyDrop, rollBossDrop } from '../../content/loot.js';
import { normalize } from '../../utils/math.js';

export function damageSystem(game) {
  return function (world, dt) {
    const bullets = world.query(['Position', 'Projectile', 'Collider']);
    const enemyTargets = world.query(['Position', 'Collider', 'AI']);
    const playerTargets = world.query(['Position', 'Collider', 'InputReceiver']);

    for (const bEid of bullets) {
      const bPos = world.getComponent(bEid, 'Position');
      const bCol = world.getComponent(bEid, 'Collider');
      const proj = world.getComponent(bEid, 'Projectile');

      const candidateTargets = proj.owner === 'player' ? enemyTargets : playerTargets;

      for (const tEid of candidateTargets) {
        if (proj.hitEntities.includes(tEid)) continue;
        if (tEid === bEid) continue;

        const tPos = world.getComponent(tEid, 'Position');
        const tCol = world.getComponent(tEid, 'Collider');
        const hit = circleCircle(bPos.x, bPos.y, bCol.radius, tPos.x, tPos.y, tCol.radius);
        if (!hit) continue;

        const health = world.getComponent(tEid, 'Health');
        if (health && health.hp > 0) {
          if (health.invulnTimer > 0) continue;
          let dmg = proj.damage;
          const perks = game.playerId >= 0
            ? world.getComponent(game.playerId, 'PerkModifier')
            : null;
          if (perks && perks.critChance > 0 && Math.random() < perks.critChance) {
            dmg *= 2;
          }
          health.hp -= dmg;
          emitBlood(game.particles, tPos.x, tPos.y, hit.nx, hit.ny);
          playHitSound();

          const vel = world.getComponent(tEid, 'Velocity');
          if (vel && proj.knockback) {
            vel.vx += hit.nx * proj.knockback * (tCol.knockbackFactor || 1);
            vel.vy += hit.ny * proj.knockback * (tCol.knockbackFactor || 1);
          }

          if (proj.cryoSlow > 0 && proj.cryoDuration > 0) {
            const existing = world.getComponent(tEid, 'CryoEffect');
            if (existing) {
              existing.timer = proj.cryoDuration;
            } else {
              world.addComponent(tEid, 'CryoEffect', new CryoEffect(1 - proj.cryoSlow, proj.cryoDuration));
            }
          }

          if (proj.explosionRadius > 0) {
            emitExplosion(game.particles, bPos.x, bPos.y);
            playExplosionSound();
            applyExplosionDamage(world, bPos, proj.explosionRadius, 20, bEid);
            game.camera.shake(8, 0.3);
          }
        }

        proj.hitEntities.push(tEid);

        if (proj.pierce <= 0) {
          world.queueDestruction(bEid);
          break;
        }
        proj.pierce--;
      }
    }

    const deadEnemies = world.query(['Position', 'Health', 'AI']);
    for (const eid of deadEnemies) {
      const health = world.getComponent(eid, 'Health');
      if (health.hp <= 0) {
        const pos = world.getComponent(eid, 'Position');
        const sv = world.getComponent(eid, 'ScoreValue');
        const ai = world.getComponent(eid, 'AI');

        game.kills++;
        game.score += sv ? sv.points : 1;
        game.waveZombiesRemaining = Math.max(0, (game.waveZombiesRemaining || 1) - 1);

        emitBlood(game.particles, pos.x, pos.y, 0, -1);
        if (sv && sv.isBoss) {
          const drop = rollBossDrop();
          spawnDrop(world, pos.x, pos.y, drop);
          spawnXPOrb(world, pos.x, pos.y, 20);
          game.camera.shake(15, 0.5);
        } else {
          spawnXPOrb(world, pos.x, pos.y, sv ? sv.points : 1);
          handleEnemyDrops(world, eid, pos, ai, game);
        }
        world.queueDestruction(eid);
      }
    }

    if (game.playerId >= 0) {
      const pH = world.getComponent(game.playerId, 'Health');
      if (pH && pH.hp <= 0) {
        game.state = 'gameover';
      }
    }
  };
}

function applyExplosionDamage(world, centerPos, radius, damage, sourceEid) {
  const targets = world.query(['Position', 'Health', 'AI']);
  for (const tEid of targets) {
    if (tEid === sourceEid) continue;
    const tPos = world.getComponent(tEid, 'Position');
    const dx = tPos.x - centerPos.x;
    const dy = tPos.y - centerPos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= radius) {
      const health = world.getComponent(tEid, 'Health');
      if (health) health.hp -= damage * (1 - dist / radius);
    }
  }
}

function spawnXPOrb(world, x, y, amount) {
  const eid = world.createEntity();
  world.addComponent(eid, 'Position', new Position(x, y));
  world.addComponent(eid, 'Velocity', new Velocity(
    (Math.random() - 0.5) * 60,
    (Math.random() - 0.5) * 60
  ));
  world.addComponent(eid, 'Sprite', {
    draw: null, width: 6, height: 6, color: '#0ff',
  });
  world.addComponent(eid, 'Collider', new Collider(4, false));
  const pickup = new Pickup('xp', amount);
  pickup.attractRadius = 40;
  pickup.lifetime = 30;
  world.addComponent(eid, 'Pickup', pickup);
}

function handleEnemyDrops(world, eid, pos, ai, game) {
  if (!ai) return;
  const drop = rollEnemyDrop(ai.type, game.wave);
  if (drop) {
    spawnDrop(world, pos.x, pos.y, drop);
  }
}

function spawnDrop(world, x, y, drop) {
  const eid = world.createEntity();
  world.addComponent(eid, 'Position', new Position(x, y));
  world.addComponent(eid, 'Velocity', new Velocity(
    (Math.random() - 0.5) * 40,
    (Math.random() - 0.5) * 40
  ));
  const colors = { health: '#f44', ammo: '#ff0', weapon: '#fff' };
  world.addComponent(eid, 'Sprite', {
    draw: null, width: 10, height: 10, color: colors[drop.type] || '#fff',
  });
  world.addComponent(eid, 'Collider', new Collider(6, false));

  if (drop.type === 'health') {
    world.addComponent(eid, 'Pickup', new Pickup('health', drop.value || 25));
  } else if (drop.type === 'weapon') {
    world.addComponent(eid, 'Pickup', new Pickup('weapon', 1));
    world.addComponent(eid, 'WeaponDrop', new WeaponDrop(drop.weaponId));
  } else if (drop.type === 'ammo') {
    world.addComponent(eid, 'Pickup', new Pickup('ammo', 1));
  }
}
