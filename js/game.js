import { World } from './ecs/world.js';
import { Input } from './utils/input.js';
import { Camera } from './render/camera.js';
import { ParticleEmitter } from './render/particles.js';
import {
  Position, Velocity, Rotation, Sprite, Health,
  Collider, InputReceiver, Weapon, PerkModifier, ScoreValue
} from './ecs/components.js';
import { playerSprite } from './render/sprite.js';
import { inputSystem } from './ecs/systems/inputSystem.js';
import { movementSystem } from './ecs/systems/movementSystem.js';
import { physicsSystem } from './ecs/systems/physicsSystem.js';
import { weaponSystem } from './ecs/systems/weaponSystem.js';
import { aiSystem, spawnZombieTest } from './ecs/systems/aiSystem.js';
import { damageSystem } from './ecs/systems/damageSystem.js';

export const ARENA_WIDTH = 2000;
export const ARENA_HEIGHT = 2000;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.world = new World();
    this.camera = new Camera(canvas);
    this.camera.arenaWidth = ARENA_WIDTH;
    this.camera.arenaHeight = ARENA_HEIGHT;
    this.particles = new ParticleEmitter();

    this.state = 'menu';
    this.score = 0;
    this.wave = 0;
    this.kills = 0;
    this.playerId = -1;
    this.waveZombiesRemaining = 0;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.camera.resize(this.canvas.width, this.canvas.height);
  }

  start() {
    this.state = 'playing';
    this.score = 0;
    this.wave = 0;
    this.kills = 0;
    this.world = new World();
    this._setupArena();
    this._spawnPlayer();
    this.world.addSystem('input', inputSystem(this));
    this.world.addSystem('movement', movementSystem());
    this.world.addSystem('physics', physicsSystem());
    this.world.addSystem('weapon', weaponSystem(this));
    this.world.addSystem('ai', aiSystem(this));
    this.world.addSystem('damage', damageSystem(this));
    this._spawnShambler();
  }

  _spawnShambler() {
    const id = spawnZombieTest(this.world, ARENA_WIDTH / 2 + 150, ARENA_HEIGHT / 2);
    this.world.addComponent(id, 'ScoreValue', new ScoreValue(1));
  }

  _setupArena() {
    this._addWall(0, 0, ARENA_WIDTH, 16);
    this._addWall(0, ARENA_HEIGHT - 16, ARENA_WIDTH, 16);
    this._addWall(0, 0, 16, ARENA_HEIGHT);
    this._addWall(ARENA_WIDTH - 16, 0, 16, ARENA_HEIGHT);
  }

  _addWall(x, y, w, h) {
    const e = this.world.createEntity();
    const col = new Collider(0, true);
    col.width = w;
    col.height = h;
    col.shape = 'aabb';
    col.layer = 'wall';
    this.world.addComponent(e, 'Position', new Position(x + w / 2, y + h / 2));
    this.world.addComponent(e, 'Collider', col);
    this.world.addComponent(e, 'Wall', { x, y, w, h });
  }

  _spawnPlayer() {
    const id = this.world.createEntity();
    this.playerId = id;
    this.world.addComponent(id, 'Position', new Position(ARENA_WIDTH / 2, ARENA_HEIGHT / 2));
    this.world.addComponent(id, 'Velocity', new Velocity());
    this.world.addComponent(id, 'Rotation', new Rotation());
    this.world.addComponent(id, 'Health', new Health(100));

    const sprite = new Sprite(() => playerSprite(), 16, 16);
    sprite.width = 24;
    sprite.height = 24;
    this.world.addComponent(id, 'Sprite', sprite);

    const col = new Collider(10, false);
    col.knockbackFactor = 0.5;
    this.world.addComponent(id, 'Collider', col);
    this.world.addComponent(id, 'InputReceiver', new InputReceiver());
    this.world.addComponent(id, 'Weapon', new Weapon('pistol'));
    this.world.addComponent(id, 'PerkModifier', new PerkModifier());
  }

  update(dt) {
    if (this.input.justPressed('KeyP') || this.input.justPressed('Escape')) {
      if (this.state === 'playing') this.state = 'paused';
      else if (this.state === 'paused') this.state = 'playing';
    }

    if (this.state === 'playing') {
      this.world.update(dt);
      this.particles.update(dt);

      if (this.playerId >= 0) {
        const pos = this.world.getComponent(this.playerId, 'Position');
        if (pos) {
          this.camera.follow(pos.x, pos.y);
        }
      }
      this.camera.update(dt);
    }

    this.input.update();
  }

  draw() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.state === 'playing' || this.state === 'paused') {
      ctx.save();
      this.camera.applyTransform(ctx);
      this._drawArena(ctx);
      this._drawEntities(ctx);
      this.particles.draw(ctx);
      ctx.restore();
    }
  }

  _drawArena(ctx) {
    ctx.fillStyle = '#222';
    ctx.fillRect(16, 16, ARENA_WIDTH - 32, ARENA_HEIGHT - 32);
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, ARENA_WIDTH - 32, ARENA_HEIGHT - 32);
  }

  _drawEntities(ctx) {
    const entities = this.world.query(['Position', 'Sprite']);
    for (const eid of entities) {
      const pos = this.world.getComponent(eid, 'Position');
      const sprite = this.world.getComponent(eid, 'Sprite');
      if (sprite.draw) {
        const img = sprite.draw();
        ctx.save();
        ctx.translate(Math.round(pos.x), Math.round(pos.y));
        const rot = this.world.getComponent(eid, 'Rotation');
        if (rot) ctx.rotate(rot.angle);
        ctx.drawImage(img, -sprite.width / 2, -sprite.height / 2, sprite.width, sprite.height);
        ctx.restore();
      }
    }
  }

  render() {
    this.draw();
    if (this.state === 'paused') {
      this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.fillStyle = '#fff';
      this.ctx.font = '48px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);
      this.ctx.font = '16px monospace';
      this.ctx.fillText('Press P or Esc to resume', this.canvas.width / 2, this.canvas.height / 2 + 40);
    }
  }
}
