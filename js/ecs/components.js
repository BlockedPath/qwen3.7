export class Position {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
}

export class Velocity {
  constructor(vx = 0, vy = 0) { this.vx = vx; this.vy = vy; }
}

export class Rotation {
  constructor(angle = 0) { this.angle = angle; }
}

export class Sprite {
  constructor(draw = null, width = 16, height = 16) {
    this.draw = draw;
    this.width = width;
    this.height = height;
    this.color = '#fff';
  }
}

export class Health {
  constructor(maxHp = 100) {
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.invulnTimer = 0;
  }
}

export class Collider {
  constructor(radius = 8, isStatic = false) {
    this.radius = radius;
    this.isStatic = isStatic;
    this.rest = 0.1;
    this.friction = 0.9;
    this.knockbackFactor = 1;
    this.layer = 'default';
  }
}

export class AI {
  constructor(type = 'shambler', speed = 60) {
    this.type = type;
    this.speed = speed;
    this.attackTimer = 0;
    this.attackRange = 24;
    this.attackDamage = 10;
    this.attackCooldown = 1;
  }
}

export class Weapon {
  constructor(weaponId = 'pistol') {
    this.weaponId = weaponId;
    this.cooldown = 0;
    this.magazine = Infinity;
    this.maxMagazine = Infinity;
    this.reloading = false;
    this.reloadTimer = 0;
  }
}

export class Pickup {
  constructor(type = 'xp', value = 1) {
    this.type = type;
    this.value = value;
    this.attractRadius = 0;
    this.lifetime = Infinity;
  }
}

export class Particle {
  constructor() {
    this.lifetime = 0.5;
    this.maxLifetime = 0.5;
    this.size = 2;
    this.color = '#f00';
    this.gravity = 0;
  }
}

export class ScoreValue {
  constructor(points = 1) {
    this.points = points;
    this.isBoss = false;
  }
}

export class InputReceiver {
  constructor() {
    this.moveX = 0;
    this.moveY = 0;
    this.aimX = 0;
    this.aimY = 0;
    this.shooting = false;
    this.dashing = false;
  }
}

export class Projectile {
  constructor(damage = 10, speed = 400) {
    this.damage = damage;
    this.speed = speed;
    this.pierce = 0;
    this.hitEntities = [];
    this.owner = 'player';
  }
}

export class BossState {
  constructor(bossId = 'abomination') {
    this.bossId = bossId;
    this.phase = 'idle';
    this.phaseTimer = 0;
    this.spawnTimer = 0;
  }
}

export class PerkModifier {
  constructor() {
    this.damageMultiplier = 1;
    this.fireRateMultiplier = 1;
    this.moveSpeedMultiplier = 1;
    this.maxHpBonus = 0;
    this.armor = 0;
    this.regenPerSec = 0;
    this.magnetRadius = 0;
    this.critChance = 0;
    this.pierceBonus = 0;
    this.cryoSlow = 0;
    this.cryoDuration = 0;
    this.explosionRadius = 0;
    this.dashUnlocked = false;
    this.dashCooldown = 3;
  }
}

export class CryoEffect {
  constructor(slowFactor = 0.7, duration = 2) {
    this.slowFactor = slowFactor;
    this.duration = duration;
    this.timer = duration;
  }
}

export class Lifetime {
  constructor(time = 2) {
    this.time = time;
  }
}

export class WeaponDrop {
  constructor(weaponId) {
    this.weaponId = weaponId;
  }
}
