import { clamp, lerp } from '../utils/math.js';

export class Camera {
  constructor(canvas) {
    this.x = 0;
    this.y = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.width = canvas.width;
    this.height = canvas.height;
    this.smoothing = 0.1;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.arenaWidth = 2000;
    this.arenaHeight = 2000;
  }

  follow(x, y) {
    this.targetX = x;
    this.targetY = y;
  }

  shake(intensity, duration) {
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
  }

  update(dt) {
    this.x = lerp(this.x, this.targetX, this.smoothing);
    this.y = lerp(this.y, this.targetY, this.smoothing);

    const halfW = this.width / 2;
    const halfH = this.height / 2;
    this.x = clamp(this.x, halfW, this.arenaWidth - halfW);
    this.y = clamp(this.y, halfH, this.arenaHeight - halfH);

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      this.shakeIntensity *= 0.9;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  applyTransform(ctx) {
    const tx = Math.round(-this.x + this.width / 2 + this.shakeX);
    const ty = Math.round(-this.y + this.height / 2 + this.shakeY);
    ctx.translate(tx, ty);
  }

  resize(w, h) {
    this.width = w;
    this.height = h;
  }
}
