import { getWeapon } from '../../content/weapons.js';
import {
  Position, Velocity, Rotation, Sprite, Collider, Projectile, Lifetime
} from '../components.js';
import { bulletSprite, rocketSprite } from '../../render/sprite.js';
import { emitMuzzleFlash } from '../../render/particles.js';
import { playFireSound } from '../../audio/audio.js';
import { randomRange } from '../../utils/math.js';

export function weaponSystem(game) {
  return function (world, dt) {
    const shooters = world.query(['Position', 'Rotation', 'Weapon', 'InputReceiver']);
    for (const eid of shooters) {
      const wep = world.getComponent(eid, 'Weapon');
      const input = world.getComponent(eid, 'InputReceiver');
      const pos = world.getComponent(eid, 'Position');
      const rot = world.getComponent(eid, 'Rotation');
      const perks = world.getComponent(eid, 'PerkModifier');

      wep.cooldown = Math.max(0, wep.cooldown - dt * 1000);

      if (wep.reloading) {
        wep.reloadTimer -= dt * 1000;
        if (wep.reloadTimer <= 0) {
          wep.reloading = false;
          wep.magazine = wep.maxMagazine;
        }
        continue;
      }

      if (input.shooting && wep.cooldown <= 0 && wep.magazine > 0) {
        const def = getWeapon(wep.weaponId);
        const fireRateMult = perks ? 1 / perks.fireRateMultiplier : 1;
        wep.cooldown = def.fireRate * fireRateMult;

        if (wep.magazine !== Infinity) wep.magazine--;

        const angle = rot.angle;
        const spreadRad = (def.spread * Math.PI) / 180;

        for (let i = 0; i < def.bulletsPerShot; i++) {
          const bulletAngle = angle + randomRange(-spreadRad, spreadRad);
          const dx = Math.cos(bulletAngle);
          const dy = Math.sin(bulletAngle);
          const bx = pos.x + dx * 18;
          const by = pos.y + dy * 18;

          const bid = world.createEntity();
          const bSpr = def.bulletType === 'rocket'
            ? new Sprite(() => rocketSprite(), 8, 8)
            : new Sprite(() => bulletSprite(), 4, 4);
          bSpr.width = def.bulletType === 'rocket' ? 12 : 6;
          bSpr.height = bSpr.width;

          world.addComponent(bid, 'Position', new Position(bx, by));
          world.addComponent(bid, 'Velocity', new Velocity(dx * def.bulletSpeed, dy * def.bulletSpeed));
          world.addComponent(bid, 'Rotation', new Rotation(bulletAngle));
          world.addComponent(bid, 'Sprite', bSpr);
          world.addComponent(bid, 'Collider', new Collider(3, false));

          const dmgMult = perks ? perks.damageMultiplier : 1;
          const proj = new Projectile(def.damage * dmgMult, def.bulletSpeed);
          proj.pierce = def.pierce + (perks ? perks.pierceBonus : 0);
          proj.owner = 'player';
          proj.knockback = def.knockback;
          proj.explosionRadius = def.explosionRadius + (perks ? perks.explosionRadius : 0);
          proj.cryoSlow = perks ? perks.cryoSlow : 0;
          proj.cryoDuration = perks ? perks.cryoDuration : 0;
          world.addComponent(bid, 'Projectile', proj);
          world.addComponent(bid, 'Lifetime', new Lifetime(2));
        }

        const dxLast = Math.cos(angle);
        const dyLast = Math.sin(angle);
        emitMuzzleFlash(game.particles, pos.x + dxLast * 18, pos.y + dyLast * 18, dxLast, dyLast);
        playFireSound(wep.weaponId);

        if (wep.magazine === 0 && wep.maxMagazine !== Infinity) {
          wep.reloading = true;
          wep.reloadTimer = def.reloadTime;
        }
      }
    }

    const lifetimes = world.query(['Lifetime']);
    for (const eid of lifetimes) {
      const lt = world.getComponent(eid, 'Lifetime');
      lt.time -= dt;
      if (lt.time <= 0) world.queueDestruction(eid);
    }
  };
}
