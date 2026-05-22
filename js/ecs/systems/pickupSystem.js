import { Position, Pickup, Health, PerkModifier, Weapon, WeaponDrop } from '../components.js';
import { playPickupSound } from '../../audio/audio.js';
import { distance } from '../../utils/math.js';

export function pickupSystem(game) {
  return function (world, dt) {
    if (game.playerId < 0) return;
    const playerPos = world.getComponent(game.playerId, 'Position');
    const playerPerks = world.getComponent(game.playerId, 'PerkModifier');
    if (!playerPos) return;

    const magnetRadius = 40 + (playerPerks ? playerPerks.magnetRadius : 0);
    const pickups = world.query(['Position', 'Pickup']);

    for (const eid of pickups) {
      const pos = world.getComponent(eid, 'Position');
      const pickup = world.getComponent(eid, 'Pickup');

      pickup.lifetime -= dt;
      if (pickup.lifetime <= 0) {
        world.queueDestruction(eid);
        continue;
      }

      const dist = distance(pos.x, pos.y, playerPos.x, playerPos.y);

      if (dist < magnetRadius) {
        const dx = playerPos.x - pos.x;
        const dy = playerPos.y - pos.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len > 0) {
          const vel = world.getComponent(eid, 'Velocity');
          if (vel) {
            vel.vx = (dx / len) * 250;
            vel.vy = (dy / len) * 250;
          }
        }
      }

      if (dist < 20) {
        applyPickup(world, eid, pickup, game);
        world.queueDestruction(eid);
      }
    }
  };
}

function applyPickup(world, eid, pickup, game) {
  playPickupSound();
  if (pickup.type === 'xp') {
    game.xp = (game.xp || 0) + pickup.value;
    checkLevelUp(game);
  } else if (pickup.type === 'health') {
    const health = world.getComponent(game.playerId, 'Health');
    if (health) {
      health.hp = Math.min(health.maxHp, health.hp + 25);
    }
  } else if (pickup.type === 'weapon') {
    const drop = world.getComponent(eid, 'WeaponDrop');
    if (!drop) return;
    const weaponId = drop.weaponId;
    if (!game.weaponSlots.includes(weaponId)) {
      if (game.weaponSlots.length < 3) {
        game.weaponSlots.push(weaponId);
      } else {
        game.weaponSlots[game.activeSlot === 0 ? 1 : 0] = weaponId;
      }
      game._updatePlayerWeapon();
    }
  }
}

function checkLevelUp(game) {
  game.level = game.level || 1;
  const xpForLevel = (game.level + 1) * 10;
  if ((game.xp || 0) >= xpForLevel) {
    game.xp = (game.xp || 0) - xpForLevel;
    game.level++;
    game.state = 'perkSelection';
    game._generatePerkChoices();
  }
}
