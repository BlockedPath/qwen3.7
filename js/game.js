import { World } from './ecs/world.js';
import { Input } from './utils/input.js';
import { Camera } from './render/camera.js';
import { ParticleEmitter } from './render/particles.js';
import {
  Position, Velocity, Rotation, Sprite, Health, AI,
  Collider, InputReceiver, Weapon, PerkModifier, ScoreValue, BossState
} from './ecs/components.js';
import { playerSprite, zombieSprite, bossSprite } from './render/sprite.js';
import { getEnemyType } from './content/enemies.js';
import { getRandomPerkChoices, applyPerk } from './content/perks.js';
import { getBossForWave, getBossDef } from './content/bosses.js';
import { getWeapon } from './content/weapons.js';
import { inputSystem } from './ecs/systems/inputSystem.js';
import { movementSystem } from './ecs/systems/movementSystem.js';
import { physicsSystem } from './ecs/systems/physicsSystem.js';
import { weaponSystem } from './ecs/systems/weaponSystem.js';
import { aiSystem } from './ecs/systems/aiSystem.js';
import { damageSystem } from './ecs/systems/damageSystem.js';
import { pickupSystem } from './ecs/systems/pickupSystem.js';
import { showGameOver } from './ui/leaderboard.js';
import { drawHUD, drawPerkSelection } from './ui/hud.js';
import { showMainMenu } from './ui/menu.js';
import { playLevelUpSound } from './audio/audio.js';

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
    this.waveSpawned = 0;
    this.waveTotal = 0;
    this.waveSpawnTimer = 0;
    this.waveTransitionTimer = 0;
    this.waveSubState = 'transition';
    this.weaponSlots = ['pistol'];
    this.activeSlot = 0;
    this.level = 1;
    this.xp = 0;
    this.perkTiers = {};
    this.perkChoices = [];
    this._gameOverShown = false;
    this._dashCooldown = 0;
    this._dashInvuln = 0;
    this._menuShown = false;
    this._damageFlash = 0;
    this._prevHp = 100;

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
    this.playerId = -1;
    this.level = 1;
    this.xp = 0;
    this.perkTiers = {};
    this.perkChoices = [];
    this.weaponSlots = ['pistol'];
    this.activeSlot = 0;
    this.waveZombiesRemaining = 0;
    this.waveSpawned = 0;
    this.waveTotal = 0;
    this.waveSpawnTimer = 0;
    this.waveTransitionTimer = 2;
    this.waveSubState = 'transition';
    this._gameOverShown = false;
    this._dashCooldown = 0;
    this._dashInvuln = 0;
    this._damageFlash = 0;
    this._prevHp = 100;

    const uiLayer = document.getElementById('ui-layer');
    if (uiLayer) uiLayer.innerHTML = '';

    this.world = new World();
    this._setupArena();
    this._spawnPlayer();

    this.world.addSystem('input', inputSystem(this));
    this.world.addSystem('movement', movementSystem());
    this.world.addSystem('physics', physicsSystem());
    this.world.addSystem('weapon', weaponSystem(this));
    this.world.addSystem('ai', aiSystem(this));
    this.world.addSystem('damage', damageSystem(this));
    this.world.addSystem('pickup', pickupSystem(this));
  }

  _startNextWave() {
    this.wave++;
    this.waveSubState = 'active';
    this.waveSpawnTimer = 0;
    this.waveSpawned = 0;

    const isBossWave = this.wave % 5 === 0;
    if (isBossWave) {
      this._spawnBoss();
      this.waveTotal = 1;
      this.waveZombiesRemaining = 1;
    } else {
      this.waveTotal = 5 + this.wave * 3;
      this.waveZombiesRemaining = this.waveTotal;
    }
  }

  _spawnBoss() {
    const bossId = getBossForWave(this.wave);
    const def = getBossDef(bossId);
    const cycle = Math.floor(this.wave / 5);
    const hp = Math.round(def.hp * (1 + cycle * 0.2));

    const id = this.world.createEntity();
    this.world.addComponent(id, 'Position', new Position(ARENA_WIDTH / 2, 60));
    this.world.addComponent(id, 'Velocity', new Velocity());
    this.world.addComponent(id, 'Rotation', new Rotation());
    this.world.addComponent(id, 'Health', new Health(hp));
    const spr = new Sprite(() => bossSprite(bossId), 32, 32);
    spr.width = def.radius * 2.5;
    spr.height = def.radius * 2.5;
    this.world.addComponent(id, 'Sprite', spr);

    const col = new Collider(def.radius, false);
    col.knockbackFactor = def.knockbackResist;
    this.world.addComponent(id, 'Collider', col);

    const ai = new AI('boss', def.speed);
    ai.attackDamage = def.damage;
    ai.attackRange = def.attackRange;
    ai.attackCooldown = def.attackCooldown;
    ai.bossId = bossId;
    this.world.addComponent(id, 'AI', ai);

    const sv = new ScoreValue(def.score);
    sv.isBoss = true;
    this.world.addComponent(id, 'ScoreValue', sv);
    this.world.addComponent(id, 'BossState', new BossState(bossId));
  }

  _updateWaves(dt) {
    if (this.waveSubState === 'transition') {
      this.waveTransitionTimer -= dt;
      if (this.waveTransitionTimer <= 0) {
        this._startNextWave();
      }
      return;
    }

    if (this.waveSpawned < this.waveTotal) {
      this.waveSpawnTimer -= dt;
      if (this.waveSpawnTimer <= 0) {
        this._spawnWaveEnemy();
        this.waveSpawned++;
        const rate = Math.max(0.2, 1.5 - this.wave * 0.05);
        this.waveSpawnTimer = rate;
      }
    }

    if (this.waveSpawned >= this.waveTotal && this.waveZombiesRemaining <= 0) {
      this.waveSubState = 'transition';
      this.waveTransitionTimer = 3;
    }
  }

  _spawnWaveEnemy() {
    const type = this._pickEnemyType();
    this._spawnEnemy(type);
  }

  _pickEnemyType() {
    const types = ['shambler'];
    if (this.wave >= 3) types.push('runner');
    if (this.wave >= 4) types.push('spitter');
    if (this.wave >= 5) types.push('brute');
    if (this.wave >= 7) types.push('exploder');

    const weights = { shambler: 10, runner: 5, spitter: 3, brute: 2, exploder: 2 };
    const pool = [];
    for (const t of types) {
      for (let i = 0; i < weights[t]; i++) pool.push(t);
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  _spawnEnemy(type) {
    const def = getEnemyType(type);
    const hpScale = 1 + Math.min(1, this.wave * 0.05);
    const spdScale = 1 + Math.min(0.3, this.wave * 0.015);
    const hp = Math.round(def.hp * hpScale);

    const edge = Math.floor(Math.random() * 4);
    let x; let y = 0;
    const margin = 40;
    const rng = (min, max) => min + Math.random() * (max - min);
    if (edge === 0) { x = rng(margin, ARENA_WIDTH - margin); y = margin; }
    else if (edge === 1) { x = rng(margin, ARENA_WIDTH - margin); y = ARENA_HEIGHT - margin; }
    else if (edge === 2) { x = margin; y = rng(margin, ARENA_HEIGHT - margin); }
    else { x = ARENA_WIDTH - margin; y = rng(margin, ARENA_HEIGHT - margin); }

    const id = this.world.createEntity();
    this.world.addComponent(id, 'Position', new Position(x, y));
    this.world.addComponent(id, 'Velocity', new Velocity());
    this.world.addComponent(id, 'Rotation', new Rotation());
    this.world.addComponent(id, 'Health', new Health(hp));
    const spr = new Sprite(() => zombieSprite(type), 16, 16);
    spr.width = def.radius * 2.4;
    spr.height = def.radius * 2.4;
    this.world.addComponent(id, 'Sprite', spr);

    const col = new Collider(def.radius, false);
    col.knockbackFactor = def.knockbackResist;
    this.world.addComponent(id, 'Collider', col);
    const ai = new AI(type, def.speed * spdScale);
    ai.attackDamage = def.damage;
    ai.attackRange = def.attackRange;
    ai.attackCooldown = def.attackCooldown;
    this.world.addComponent(id, 'AI', ai);
    this.world.addComponent(id, 'ScoreValue', new ScoreValue(def.score));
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

  _generatePerkChoices() {
    this.perkChoices = getRandomPerkChoices(this.perkTiers);
    playLevelUpSound();
    if (this.perkChoices.length === 0 && this.playerId >= 0) {
      const health = this.world.getComponent(this.playerId, 'Health');
      if (health) health.hp = Math.min(health.maxHp, health.hp + 25);
      this.state = 'playing';
    }
  }

  _selectPerk(index) {
    const perk = this.perkChoices[index];
    if (!perk) {
      this.state = 'playing';
      return;
    }
    const perks = this.world.getComponent(this.playerId, 'PerkModifier');
    if (!perks) {
      this.state = 'playing';
      return;
    }

    applyPerk(perk.id, perks);
    this.perkTiers[perk.id] = (this.perkTiers[perk.id] || 0) + 1;

    if (perk.id === 'maxHealth') {
      const health = this.world.getComponent(this.playerId, 'Health');
      health.maxHp = 100 + perks.maxHpBonus;
      health.hp = Math.min(health.maxHp, health.hp + 25);
    }

    this.perkChoices = [];
    this.state = 'playing';
  }

  _updatePlayerWeapon() {
    const weapon = this.world.getComponent(this.playerId, 'Weapon');
    if (!weapon) return;
    weapon.weaponId = this.weaponSlots[this.activeSlot];
    const def = getWeapon(weapon.weaponId);
    weapon.maxMagazine = def.magSize;
    weapon.magazine = def.magSize;
    weapon.reloading = false;
    weapon.cooldown = 0;
  }

  _manualReload() {
    const weapon = this.world.getComponent(this.playerId, 'Weapon');
    if (!weapon || weapon.weaponId === 'pistol') return;
    if (weapon.reloading) return;
    const def = getWeapon(weapon.weaponId);
    weapon.reloading = true;
    weapon.reloadTimer = def.reloadTime;
  }

  _tryDash() {
    if (this.state !== 'playing') return;
    if (this.playerId < 0) return;
    const perks = this.world.getComponent(this.playerId, 'PerkModifier');
    if (!perks || !perks.dashUnlocked) return;
    if (this._dashCooldown > 0) return;

    const input = this.world.getComponent(this.playerId, 'InputReceiver');
    const vel = this.world.getComponent(this.playerId, 'Velocity');
    const rot = this.world.getComponent(this.playerId, 'Rotation');
    if (!vel) return;

    let dx = input ? input.moveX : 0;
    let dy = input ? input.moveY : 0;
    if (dx === 0 && dy === 0 && rot) {
      dx = Math.cos(rot.angle);
      dy = Math.sin(rot.angle);
    }
    if (dx === 0 && dy === 0) return;

    const len = Math.sqrt(dx * dx + dy * dy);
    dx /= len;
    dy /= len;

    vel.vx = dx * 600;
    vel.vy = dy * 600;
    this._dashCooldown = perks.dashCooldown || 3;

    const health = this.world.getComponent(this.playerId, 'Health');
    if (health) health.invulnTimer = 0.2;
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
      if (this.input.justPressed('Digit1')) {
        this.activeSlot = 0;
        this._updatePlayerWeapon();
      }
      if (this.input.justPressed('Digit2') && this.weaponSlots.length >= 2) {
        this.activeSlot = 1;
        this._updatePlayerWeapon();
      }
      if (this.input.justPressed('Digit3') && this.weaponSlots.length >= 3) {
        this.activeSlot = 2;
        this._updatePlayerWeapon();
      }
      if (this.input.justPressed('KeyR')) {
        this._manualReload();
      }
      if (this.input.justPressed('ShiftLeft') || this.input.justPressed('ShiftRight')) {
        this._tryDash();
      }

      this._dashCooldown = Math.max(0, this._dashCooldown - dt);

      if (this.playerId >= 0) {
        const pos = this.world.getComponent(this.playerId, 'Position');
        if (pos) {
          this.camera.follow(pos.x, pos.y);
        }
      }
      this.camera.update(dt);

      this._updateWaves(dt);
      this.world.update(dt);
      this.particles.update(dt);

      if (this.playerId >= 0) {
        const perks = this.world.getComponent(this.playerId, 'PerkModifier');
        const health = this.world.getComponent(this.playerId, 'Health');
        if (perks && health && perks.regenPerSec > 0 && health.hp > 0) {
          health.hp = Math.min(health.maxHp, health.hp + perks.regenPerSec * dt);
        }
      }

      if (this.playerId >= 0) {
        const health = this.world.getComponent(this.playerId, 'Health');
        if (health) health.invulnTimer = Math.max(0, health.invulnTimer - dt);
      }

      if (this.playerId >= 0) {
        const health = this.world.getComponent(this.playerId, 'Health');
        if (health) {
          if (health.hp < (this._prevHp || health.maxHp)) {
            const drop = (this._prevHp || health.maxHp) - health.hp;
            this._damageFlash = Math.min(1, drop / 20);
          }
          this._prevHp = health.hp;
        }
      }
    }

    if (this.state === 'perkSelection') {
      if (this.input.justPressed('Digit1')) this._selectPerk(0);
      if (this.input.justPressed('Digit2')) this._selectPerk(1);
      if (this.input.justPressed('Digit3')) this._selectPerk(2);
    }

    if (this.state === 'gameover' && !this._gameOverShown) {
      this._gameOverShown = true;
      showGameOver(this);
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
    if (this.state === 'menu' && !this._menuShown) {
      this._menuShown = true;
      showMainMenu(this);
    }

    if (this.state === 'menu') {
      this.ctx.fillStyle = '#111';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }

    this.draw();
    if (this.state === 'playing') {
      drawHUD(this.ctx, this);
    }
    if (this.state === 'perkSelection') {
      drawHUD(this.ctx, this);
      drawPerkSelection(this.ctx, this);
    }
    if (this._damageFlash > 0) {
      this.ctx.fillStyle = `rgba(255, 0, 0, ${this._damageFlash * 0.3})`;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      this._damageFlash = Math.max(0, this._damageFlash - 0.05);
    }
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
