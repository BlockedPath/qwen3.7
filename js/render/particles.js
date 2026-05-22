import { randomRange } from '../utils/math.js';

export class ParticleEmitter {
  constructor() {
    this.particles = [];
  }

  emit(x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      const angle = randomRange(opts.angleMin || 0, opts.angleMax || Math.PI * 2);
      const speed = randomRange(opts.speedMin || 20, opts.speedMax || 100);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: randomRange(opts.lifeMin || 0.2, opts.lifeMax || 0.6),
        maxLife: opts.lifeMax || 0.6,
        size: opts.size || 2,
        color: opts.color || '#f00',
        gravity: opts.gravity || 0,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

export function emitBlood(emitter, x, y, dirX, dirY) {
  const baseAngle = Math.atan2(dirY, dirX);
  emitter.emit(x, y, 8, {
    angleMin: baseAngle - 0.8,
    angleMax: baseAngle + 0.8,
    speedMin: 50,
    speedMax: 150,
    lifeMin: 0.15,
    lifeMax: 0.4,
    size: 2,
    color: '#a02',
  });
}

export function emitMuzzleFlash(emitter, x, y, dirX, dirY) {
  const baseAngle = Math.atan2(dirY, dirX);
  emitter.emit(x, y, 4, {
    angleMin: baseAngle - 0.3,
    angleMax: baseAngle + 0.3,
    speedMin: 80,
    speedMax: 200,
    lifeMin: 0.05,
    lifeMax: 0.12,
    size: 3,
    color: '#ff0',
  });
}

export function emitExplosion(emitter, x, y) {
  emitter.emit(x, y, 20, {
    speedMin: 30,
    speedMax: 200,
    lifeMin: 0.2,
    lifeMax: 0.5,
    size: 3,
    color: '#f80',
    gravity: 100,
  });
  emitter.emit(x, y, 10, {
    speedMin: 10,
    speedMax: 80,
    lifeMin: 0.3,
    lifeMax: 0.7,
    size: 4,
    color: '#333',
    gravity: -20,
  });
}
