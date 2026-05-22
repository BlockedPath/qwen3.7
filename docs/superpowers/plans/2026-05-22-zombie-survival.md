# Zombie Survival Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a top-down twin-stick zombie shooter with endless waves, weapons, perks, and boss fights — playable in any browser with no build step.

**Architecture:** Custom lightweight ECS (Entity Component System) drives all game entities. A 2D physics engine handles collisions and knockback. Vanilla HTML5 Canvas renders pixel-art sprites (procedurally generated, no external assets needed). DOM handles menus and perk-selection modals.

**Tech Stack:** Vanilla JavaScript (ES Modules), HTML5 Canvas, Web Audio API, localStorage. No framework, no build step, no npm packages.

**Reference spec:** `docs/superpowers/specs/2026-05-22-zombie-survival-design.md`

---

## File Structure

```
js/
├── main.js                 # Entry point, requestAnimationFrame game loop
├── game.js                 # Game class, state machine
├── ecs/
│   ├── world.js            # Entity IDs, component storage, system registration
│   ├── components.js       # Component factory functions
│   └── systems/
│       ├── inputSystem.js
│       ├── movementSystem.js
│       ├── physicsSystem.js
│       ├── aiSystem.js
│       ├── weaponSystem.js
│       ├── damageSystem.js
│       ├── particleSystem.js
│       ├── pickupSystem.js
│       ├── renderSystem.js
│       └── uiSystem.js
├── physics/
│   └── engine.js           # Collision detection, resolution, spatial grid
├── content/
│   ├── weapons.js           # Weapon definitions
│   ├── enemies.js           # Zombie archetypes
│   ├── bosses.js            # Boss definitions + AI states
│   ├── perks.js             # Perk definitions + tier data
│   └── loot.js              # Drop tables
├── ui/
│   ├── hud.js               # In-game HUD (HP, weapon, score, wave, perks)
│   ├── menu.js              # Main menu
│   └── leaderboard.js       # Game over + high scores
├── render/
│   ├── camera.js            # Camera follow, clamping, screen shake
│   ├── sprite.js            # Procedural sprite generation, pixel-art draw helpers
│   └── particles.js         # Particle emitter
├── audio/
│   └── audio.js             # Web Audio API wrapper
└── utils/
    ├── math.js              # Vec2, clamp, lerp, normalize, distance, rng
    ├── input.js             # Keyboard + Mouse state
    ├── storage.js           # localStorage wrapper
    └── test.js              # Minimal test harness (assert + run)
```

---

## Phase 1: Foundation

### Task 1: Project Scaffolding + Test Harness

**Files:**
- Create: `index.html`
- Create: `css/style.css`
- Create: `tests.html`
- Create: `js/utils/test.js`

- [ ] **Step 1: Create `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Zombie Survival</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <canvas id="game"></canvas>
  <div id="ui-layer"></div>
  <script type="module" src="js/main.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create `css/style.css`**

```css
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 100%; height: 100%; overflow: hidden; background: #111; }
canvas { display: block; }
#ui-layer {
  position: fixed; top: 0; left: 0; width: 100%; height: 100%;
  pointer-events: none; z-index: 10;
}
#ui-layer > * { pointer-events: auto; }
```

- [ ] **Step 3: Create `js/utils/test.js`**

```javascript
let passed = 0;
let failed = 0;

export function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

export function assertClose(a, b, epsilon, message) {
  if (Math.abs(a - b) > (epsilon || 0.001)) {
    throw new Error(message || `Expected ${a} ≈ ${b} (±${epsilon || 0.001})`);
  }
}

export function describe(name, fn) {
  console.group(`Suite: ${name}`);
  fn();
  console.groupEnd();
}

export function it(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    console.error(`  ✗ ${name}: ${e.message}`);
  }
}

export function summarize() {
  console.log(`\n${passed} passed, ${failed} failed`);
  return failed === 0;
}
```

- [ ] **Step 4: Create `tests.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Zombie Survival - Tests</title>
</head>
<body>
  <pre id="output" style="font-family:monospace;padding:1em;white-space:pre-wrap"></pre>
  <script type="module">
    const origLog = console.log;
    const origError = console.error;
    const origGroup = console.group;
    const origGroupEnd = console.groupEnd;
    const output = document.getElementById('output');

    function append(text) { output.textContent += text + '\n'; }

    console.log = (...args) => { origLog(...args); append(args.join(' ')); };
    console.error = (...args) => { origError(...args); append('FAIL: ' + args.join(' ')); };
    console.group = (name) => { origGroup(name); append('▼ ' + name); };
    console.groupEnd = () => { origGroupEnd(); };

    await import('./js/utils/math.test.js');
    const { summarize } = await import('./js/utils/test.js');
    const ok = summarize();
    append(ok ? '\nALL TESTS PASSED' : '\nSOME TESTS FAILED');
    document.body.style.background = ok ? '#1a3a1a' : '#3a1a1a';
    document.body.style.color = '#eee';
  </script>
</body>
</html>
```

- [ ] **Step 5: Start a local HTTP server and verify**

```bash
npx serve .
```

Open `http://localhost:3000` — should see a blank dark page (no errors in console).
Open `http://localhost:3000/tests.html` — should see the test runner page (no suite files yet, that's fine).

- [ ] **Step 6: Add `.superpowers/` and `node_modules/` to `.gitignore`**

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: project scaffolding with canvas, CSS, test harness"
```

---

### Task 2: Math Utilities

**Files:**
- Create: `js/utils/math.js`
- Create: `js/utils/math.test.js`

- [ ] **Step 1: Write the test file `js/utils/math.test.js`**

```javascript
import { describe, it, assert, assertClose } from './test.js';
import {
  Vec2, clamp, lerp, normalize, distance,
  angleBetween, randomRange, randomInt
} from './math.js';

describe('Vec2', () => {
  it('creates with x, y', () => {
    const v = new Vec2(3, 4);
    assert(v.x === 3 && v.y === 4);
  });

  it('calculates length', () => {
    assert(new Vec2(3, 4).length() === 5);
  });

  it('normalizes to unit vector', () => {
    const n = new Vec2(3, 4).normalized();
    assertClose(n.length(), 1, 0.0001);
  });

  it('handles zero-length normalize', () => {
    const n = new Vec2(0, 0).normalized();
    assert(n.x === 0 && n.y === 0);
  });
});

describe('clamp', () => {
  it('clamps below', () => assert(clamp(-5, 0, 10) === 0));
  it('clamps above', () => assert(clamp(15, 0, 10) === 10));
  it('passes through middle', () => assert(clamp(5, 0, 10) === 5));
});

describe('lerp', () => {
  it('interpolates at 0', () => assert(lerp(10, 20, 0) === 10));
  it('interpolates at 1', () => assert(lerp(10, 20, 1) === 20));
  it('interpolates at 0.5', () => assert(lerp(10, 20, 0.5) === 15));
});

describe('normalize', () => {
  it('normalizes diagonal input', () => {
    const n = normalize(1, 1);
    assertClose(n.x * n.x + n.y * n.y, 1, 0.0001);
  });
  it('returns zero for zero input', () => {
    const n = normalize(0, 0);
    assert(n.x === 0 && n.y === 0);
  });
});

describe('distance', () => {
  it('calculates distance between two points', () => {
    assertClose(distance(0, 0, 3, 4), 5, 0.0001);
  });
});

describe('angleBetween', () => {
  it('returns 0 for east direction', () => {
    assertClose(angleBetween(0, 0, 1, 0), 0, 0.0001);
  });
  it('returns PI/2 for south direction', () => {
    assertClose(angleBetween(0, 0, 0, 1), Math.PI / 2, 0.0001);
  });
});

describe('randomRange', () => {
  it('returns value within range', () => {
    for (let i = 0; i < 100; i++) {
      const v = randomRange(5, 10);
      assert(v >= 5 && v <= 10, `Got ${v}`);
    }
  });
});

describe('randomInt', () => {
  it('returns integer within range', () => {
    for (let i = 0; i < 100; i++) {
      const v = randomInt(1, 6);
      assert(v >= 1 && v <= 6 && Number.isInteger(v), `Got ${v}`);
    }
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Open `http://localhost:3000/tests.html` — should show failures for missing `math.js` module.

- [ ] **Step 3: Implement `js/utils/math.js`**

```javascript
export class Vec2 {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  normalized() {
    const len = this.length();
    if (len === 0) return new Vec2(0, 0);
    return new Vec2(this.x / len, this.y / len);
  }
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function normalize(x, y) {
  const len = Math.sqrt(x * x + y * y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

export function distance(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function angleBetween(x1, y1, x2, y2) {
  return Math.atan2(y2 - y1, x2 - x1);
}

export function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export function randomInt(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}
```

- [ ] **Step 4: Run tests to verify they pass**

Open `http://localhost:3000/tests.html` — should show `ALL TESTS PASSED` with green background.

- [ ] **Step 5: Commit**

```bash
git add js/utils/math.js js/utils/math.test.js
git commit -m "feat: math utilities (Vec2, clamp, lerp, normalize, distance, rng)"
```

---

### Task 3: Input System

**Files:**
- Create: `js/utils/input.js`
- Create: `js/utils/input.test.js`

- [ ] **Step 1: Write the test file `js/utils/input.test.js`**

```javascript
import { describe, it, assert } from './test.js';
import { Input } from './input.js';

describe('Input', () => {
  it('tracks key state', () => {
    const input = new Input(document.createElement('canvas'));
    input._onKeyDown({ code: 'KeyW', preventDefault() {} });
    assert(input.isDown('KeyW') === true);
    input._onKeyUp({ code: 'KeyW', preventDefault() {} });
    assert(input.isDown('KeyW') === false);
  });

  it('tracks mouse position', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800; canvas.height = 600;
    const input = new Input(canvas);
    input._onMouseMove({ clientX: 100, clientY: 200 });
    assert(input.mouseX === 100 && input.mouseY === 200);
  });

  it('tracks mouse button state', () => {
    const input = new Input(document.createElement('canvas'));
    assert(input.mouseDown === false);
    input._onMouseDown({ button: 0, preventDefault() {} });
    assert(input.mouseDown === true);
    input._onMouseUp({ button: 0, preventDefault() {} });
    assert(input.mouseDown === false);
  });

  it('detects key just-pressed', () => {
    const input = new Input(document.createElement('canvas'));
    input._onKeyDown({ code: 'KeyR', preventDefault() {} });
    assert(input.justPressed('KeyR') === true);
    input.update();
    assert(input.justPressed('KeyR') === false);
    assert(input.isDown('KeyR') === true);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Open `http://localhost:3000/tests.html` (add input test import) — should fail.

- [ ] **Step 3: Implement `js/utils/input.js`**

```javascript
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.justPressedKeys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.mouseJustPressed = false;
    this.canvas = canvas;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);

    if (canvas.addEventListener) {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      canvas.addEventListener('mousemove', this._onMouseMove);
      canvas.addEventListener('mousedown', this._onMouseDown);
      canvas.addEventListener('mouseup', this._onMouseUp);
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  _onKeyDown(e) {
    e.preventDefault();
    if (!this.keys.has(e.code)) {
      this.justPressedKeys.add(e.code);
    }
    this.keys.add(e.code);
  }

  _onKeyUp(e) {
    e.preventDefault();
    this.keys.delete(e.code);
  }

  _onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
  }

  _onMouseDown(e) {
    e.preventDefault();
    if (e.button === 0) {
      this.mouseDown = true;
      this.mouseJustPressed = true;
    }
  }

  _onMouseUp(e) {
    e.preventDefault();
    if (e.button === 0) this.mouseDown = false;
  }

  isDown(code) {
    return this.keys.has(code);
  }

  justPressed(code) {
    return this.justPressedKeys.has(code);
  }

  update() {
    this.justPressedKeys.clear();
    this.mouseJustPressed = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    this.canvas.removeEventListener('mouseup', this._onMouseUp);
  }
}
```

- [ ] **Step 4: Add input test import to `tests.html`**

Add this line in the test script block before the `summarize()` call:

```javascript
await import('./js/utils/input.test.js');
```

- [ ] **Step 5: Run tests to verify they pass**

Open `http://localhost:3000/tests.html` — all tests should pass.

- [ ] **Step 6: Commit**

```bash
git add js/utils/input.js js/utils/input.test.js tests.html
git commit -m "feat: input system with keyboard and mouse polling"
```

---

### Task 4: ECS Framework

**Files:**
- Create: `js/ecs/world.js`
- Create: `js/ecs/components.js`
- Create: `js/ecs/world.test.js`

- [ ] **Step 1: Write the test file `js/ecs/world.test.js`**

```javascript
import { describe, it, assert } from '../utils/test.js';
import { World } from './world.js';
import { Position, Velocity, Health } from './components.js';

describe('World', () => {
  it('creates entities with incrementing IDs', () => {
    const world = new World();
    const e1 = world.createEntity();
    const e2 = world.createEntity();
    assert(e1 === 0, `Expected 0 got ${e1}`);
    assert(e2 === 1, `Expected 1 got ${e2}`);
  });

  it('adds and retrieves components', () => {
    const world = new World();
    const e = world.createEntity();
    const pos = new Position(10, 20);
    world.addComponent(e, 'Position', pos);
    assert(world.getComponent(e, 'Position').x === 10);
  });

  it('queries entities by component types', () => {
    const world = new World();
    const e1 = world.createEntity();
    world.addComponent(e1, 'Position', new Position(0, 0));
    world.addComponent(e1, 'Velocity', new Velocity(1, 0));

    const e2 = world.createEntity();
    world.addComponent(e2, 'Position', new Position(5, 5));

    const results = world.query(['Position', 'Velocity']);
    assert(results.length === 1, `Expected 1 got ${results.length}`);
    assert(results[0] === e1);
  });

  it('destroys entities and removes components', () => {
    const world = new World();
    const e = world.createEntity();
    world.addComponent(e, 'Position', new Position(0, 0));
    world.addComponent(e, 'Health', new Health(100));
    world.destroyEntity(e);
    assert(world.getComponent(e, 'Position') === undefined);
    assert(world.query(['Position']).length === 0);
  });

  it('registers and runs systems', () => {
    const world = new World();
    let ran = false;
    world.addSystem('test', (w, dt) => { ran = true; });
    world.update(16);
    assert(ran === true);
  });

  it('processes deferred destruction after update', () => {
    const world = new World();
    const e = world.createEntity();
    world.addComponent(e, 'Position', new Position(0, 0));
    world.queueDestruction(e);
    assert(world.getComponent(e, 'Position') !== undefined, 'Should still exist before update');

    world.update(16);
    assert(world.getComponent(e, 'Position') === undefined, 'Should be destroyed after update');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Add `await import('./js/ecs/world.test.js');` to `tests.html`, open it — should fail.

- [ ] **Step 3: Implement `js/ecs/components.js`**

```javascript
export class Position {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
}

export class Velocity {
  constructor(vx = 0, vy = 0) {
    this.vx = vx;
    this.vy = vy;
  }
}

export class Rotation {
  constructor(angle = 0) {
    this.angle = angle;
  }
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
```

- [ ] **Step 4: Implement `js/ecs/world.js`**

```javascript
export class World {
  constructor() {
    this.nextId = 0;
    this.entities = new Set();
    this.components = new Map();
    this.systems = [];
    this.destroyQueue = [];
  }

  createEntity() {
    const id = this.nextId++;
    this.entities.add(id);
    return id;
  }

  addComponent(entityId, typeName, data) {
    if (!this.components.has(typeName)) {
      this.components.set(typeName, new Map());
    }
    this.components.get(typeName).set(entityId, data);
  }

  getComponent(entityId, typeName) {
    const compMap = this.components.get(typeName);
    return compMap ? compMap.get(entityId) : undefined;
  }

  removeComponent(entityId, typeName) {
    const compMap = this.components.get(typeName);
    if (compMap) compMap.delete(entityId);
  }

  hasComponent(entityId, typeName) {
    const compMap = this.components.get(typeName);
    return compMap ? compMap.has(entityId) : false;
  }

  query(typeNames) {
    if (typeNames.length === 0) return [];
    const first = this.components.get(typeNames[0]);
    if (!first) return [];

    const candidates = [];
    for (const entityId of first.keys()) {
      if (!this.entities.has(entityId)) continue;
      let hasAll = true;
      for (let i = 1; i < typeNames.length; i++) {
        if (!this.hasComponent(entityId, typeNames[i])) {
          hasAll = false;
          break;
        }
      }
      if (hasAll) candidates.push(entityId);
    }
    return candidates;
  }

  addSystem(name, updateFn) {
    this.systems.push({ name, updateFn });
  }

  queueDestruction(entityId) {
    this.destroyQueue.push(entityId);
  }

  destroyEntity(entityId) {
    this.entities.delete(entityId);
    for (const compMap of this.components.values()) {
      compMap.delete(entityId);
    }
  }

  _processDestruction() {
    for (const entityId of this.destroyQueue) {
      this.destroyEntity(entityId);
    }
    this.destroyQueue.length = 0;
  }

  update(dt) {
    for (const system of this.systems) {
      system.updateFn(this, dt);
    }
    this._processDestruction();
  }
}
```

- [ ] **Step 5: Run tests to verify they pass**

Open `http://localhost:3000/tests.html` — all ECS tests should pass.

- [ ] **Step 6: Commit**

```bash
git add js/ecs/ js/utils/test.js tests.html
git commit -m "feat: ECS framework with world, components, system registration"
```

---

## Phase 2: Core Engine

### Task 5: Sprite Renderer + Camera

**Files:**
- Create: `js/render/sprite.js`
- Create: `js/render/camera.js`
- Create: `js/render/particles.js`

- [ ] **Step 1: Implement `js/render/sprite.js` — procedural pixel-art sprite generator**

```javascript
const spriteCache = new Map();

export function generateSprite(id, size, drawFn) {
  if (spriteCache.has(id)) return spriteCache.get(id);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  spriteCache.set(id, canvas);
  return canvas;
}

export function playerSprite() {
  return generateSprite('player', 16, (ctx, s) => {
    ctx.fillStyle = '#4a7';
    ctx.fillRect(2, 2, s - 4, s - 4);
    ctx.fillStyle = '#5c8';
    ctx.fillRect(4, 4, 4, 4);
    ctx.fillStyle = '#396';
    ctx.fillRect(s - 8, s / 2 - 2, 8, 4);
  });
}

export function zombieSprite(type = 'shambler') {
  const colors = {
    shambler: '#6a6',
    runner: '#8a4',
    brute: '#463',
    spitter: '#a8c',
    exploder: '#c44',
  };
  return generateSprite(`zombie-${type}`, 16, (ctx, s) => {
    ctx.fillStyle = colors[type] || '#6a6';
    ctx.fillRect(3, 2, s - 6, s - 4);
    ctx.fillStyle = '#222';
    ctx.fillRect(5, 5, 2, 2);
    ctx.fillRect(s - 7, 5, 2, 2);
  });
}

export function bossSprite(bossId) {
  const colors = {
    abomination: '#5a3',
    hiveQueen: '#93c',
    plagueBearer: '#a63',
  };
  return generateSprite(`boss-${bossId}`, 32, (ctx, s) => {
    ctx.fillStyle = colors[bossId] || '#600';
    ctx.fillRect(2, 2, s - 4, s - 4);
    ctx.fillStyle = '#f00';
    ctx.fillRect(8, 8, 4, 4);
    ctx.fillRect(s - 12, 8, 4, 4);
    ctx.fillStyle = '#ff0';
    ctx.fillRect(10, s - 12, s - 20, 4);
  });
}

export function bulletSprite() {
  return generateSprite('bullet', 4, (ctx) => {
    ctx.fillStyle = '#ff0';
    ctx.fillRect(0, 0, 4, 4);
  });
}

export function rocketSprite() {
  return generateSprite('rocket', 8, (ctx, s) => {
    ctx.fillStyle = '#888';
    ctx.fillRect(1, 2, s - 2, s - 4);
    ctx.fillStyle = '#f80';
    ctx.fillRect(0, s - 3, 3, 2);
  });
}

export function pickupSprite(type) {
  const colors = { xp: '#0ff', health: '#f44', ammo: '#ff0', weapon: '#fff' };
  return generateSprite(`pickup-${type}`, 10, (ctx, s) => {
    ctx.fillStyle = colors[type] || '#fff';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s / 2 - 1, 0, Math.PI * 2);
    ctx.fill();
  });
}
```

- [ ] **Step 2: Implement `js/render/camera.js`**

```javascript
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
```

- [ ] **Step 3: Implement `js/render/particles.js`**

```javascript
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
```

- [ ] **Step 4: Verify with browser**

Open `http://localhost:3000` — still blank (no game loop yet), no console errors.

- [ ] **Step 5: Commit**

```bash
git add js/render/
git commit -m "feat: sprite renderer, camera system, particle emitter"
```

---

### Task 6: Physics Engine

**Files:**
- Create: `js/physics/engine.js`
- Create: `js/physics/engine.test.js`

- [ ] **Step 1: Write the test file `js/physics/engine.test.js`**

```javascript
import { describe, it, assert, assertClose } from '../utils/test.js';
import {
  circleCircle, circleAABB, resolveCollision,
  SpatialGrid
} from './engine.js';

describe('circleCircle', () => {
  it('detects overlapping circles', () => {
    const result = circleCircle(0, 0, 10, 15, 0, 10);
    assert(result !== null, 'Should collide');
    assertClose(result.depth, 5, 0.01);
  });

  it('returns null for non-overlapping circles', () => {
    const result = circleCircle(0, 0, 5, 20, 0, 5);
    assert(result === null, 'Should not collide');
  });

  it('handles circles touching exactly', () => {
    const result = circleCircle(0, 0, 5, 10, 0, 5);
    assert(result !== null, 'Should collide at edge');
  });
});

describe('circleAABB', () => {
  it('detects circle overlapping box', () => {
    const result = circleAABB(10, 10, 8, 0, 0, 20, 20);
    assert(result !== null, 'Should collide');
  });

  it('returns null for circle outside box', () => {
    const result = circleAABB(50, 50, 5, 0, 0, 20, 20);
    assert(result === null, 'Should not collide');
  });
});

describe('resolveCollision', () => {
  it('separates overlapping dynamic circles', () => {
    const a = { x: 0, y: 0, vx: 0, vy: 0, radius: 10, isStatic: false, rest: 0.1, friction: 0.9, knockbackFactor: 1 };
    const b = { x: 15, y: 0, vx: 0, vy: 0, radius: 10, isStatic: false, rest: 0.1, friction: 0.9, knockbackFactor: 1 };
    resolveCollision(a, b, circleCircle(a.x, a.y, a.radius, b.x, b.y, b.radius));
    assert(Math.abs(a.x - b.x) >= 20 - 0.5, 'Circles should be separated');
  });

  it('pushes dynamic circle away from static wall', () => {
    const a = { x: 15, y: 15, vx: 0, vy: 0, radius: 10, isStatic: false, rest: 0.1, friction: 0.9, knockbackFactor: 1 };
    const b = { x: 0, y: 0, width: 20, height: 20, isStatic: true, rest: 0, friction: 0.9, knockbackFactor: 1 };
    resolveCollision(a, b, circleAABB(a.x, a.y, a.radius, b.x, b.y, b.width, b.height));
    assert(a.x > 25, `Dynamic should be pushed out, got x=${a.x}`);
  });
});

describe('SpatialGrid', () => {
  it('inserts and retrieves entities in correct cells', () => {
    const grid = new SpatialGrid(64);
    grid.insert('a', 10, 10, 10);
    grid.insert('b', 200, 200, 10);
    const nearA = grid.queryNear(10, 10, 10);
    assert(nearA.has('a'), 'Should find entity a near itself');
    assert(!nearA.has('b'), 'Should not find b near a');
  });

  it('finds nearby entities in adjacent cells', () => {
    const grid = new SpatialGrid(64);
    grid.insert('a', 0, 0, 10);
    grid.insert('b', 60, 0, 10);
    const near = grid.queryNear(0, 0, 10);
    assert(near.has('b'), 'Should find b in adjacent cell');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Add `await import('./js/physics/engine.test.js');` to `tests.html`, open it.

- [ ] **Step 3: Implement `js/physics/engine.js`**

```javascript
import { clamp } from '../utils/math.js';

export function circleCircle(x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const sumR = r1 + r2;
  if (dist >= sumR) return null;
  const depth = sumR - dist;
  const nx = dist > 0 ? dx / dist : 1;
  const ny = dist > 0 ? dy / dist : 0;
  return { nx, ny, depth };
}

export function circleAABB(cx, cy, r, bx, by, bw, bh) {
  const closestX = clamp(cx, bx, bx + bw);
  const closestY = clamp(cy, by, by + bh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist >= r) return null;
  const depth = r - dist;
  const nx = dist > 0 ? dx / dist : 0;
  const ny = dist > 0 ? dy / dist : -1;
  return { nx, ny, depth };
}

export function resolveCollision(a, b, collision) {
  if (!collision) return;
  const { nx, ny, depth } = collision;

  const aStatic = a.isStatic;
  const bStatic = b.isStatic;

  if (aStatic && bStatic) return;

  if (!aStatic && !bStatic) {
    a.x -= nx * depth * 0.5;
    a.y -= ny * depth * 0.5;
    b.x += nx * depth * 0.5;
    b.y += ny * depth * 0.5;
  } else if (aStatic) {
    b.x += nx * depth;
    b.y += ny * depth;
  } else {
    a.x -= nx * depth;
    a.y -= ny * depth;
  }

  const relVx = (a.vx || 0) - (b.vx || 0);
  const relVy = (a.vy || 0) - (b.vy || 0);
  const relDot = relVx * nx + relVy * ny;

  if (relDot > 0) return;

  const rest = Math.min(a.rest || 0, b.rest || 0);
  const j = -(1 + rest) * relDot;

  if (!aStatic) {
    a.vx += j * nx * (a.knockbackFactor || 1);
    a.vy += j * ny * (a.knockbackFactor || 1);
  }
  if (!bStatic) {
    b.vx -= j * nx * (b.knockbackFactor || 1);
    b.vy -= j * ny * (b.knockbackFactor || 1);
  }
}

export class SpatialGrid {
  constructor(cellSize = 64) {
    this.cellSize = cellSize;
    this.cells = new Map();
  }

  clear() {
    this.cells.clear();
  }

  _key(cx, cy) {
    return cx + ',' + cy;
  }

  _cellCoords(x, y) {
    return [Math.floor(x / this.cellSize), Math.floor(y / this.cellSize)];
  }

  insert(id, x, y, radius) {
    const [minCx] = this._cellCoords(x - radius, y - radius);
    const [maxCx, maxCy] = this._cellCoords(x + radius, y + radius);
    const [, minCy] = this._cellCoords(x - radius, y - radius);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = this._key(cx, cy);
        if (!this.cells.has(key)) this.cells.set(key, new Set());
        this.cells.get(key).add(id);
      }
    }
  }

  queryNear(x, y, radius) {
    const result = new Set();
    const [minCx] = this._cellCoords(x - radius, y - radius);
    const [maxCx, maxCy] = this._cellCoords(x + radius, y + radius);
    const [, minCy] = this._cellCoords(x - radius, y - radius);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const cell = this.cells.get(this._key(cx, cy));
        if (cell) {
          for (const id of cell) result.add(id);
        }
      }
    }
    return result;
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Open `http://localhost:3000/tests.html` — all physics tests should pass.

- [ ] **Step 5: Commit**

```bash
git add js/physics/ tests.html
git commit -m "feat: physics engine with circle/AABB collision, spatial grid, knockback"
```

---

### Task 7: Game Loop + Main Entry

**Files:**
- Create: `js/game.js`
- Create: `js/main.js`

- [ ] **Step 1: Implement `js/game.js`**

```javascript
import { World } from './ecs/world.js';
import { Input } from './utils/input.js';
import { Camera } from './render/camera.js';
import { ParticleEmitter } from './render/particles.js';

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
  }

  _setupArena() {
    this._addWall(0, 0, ARENA_WIDTH, 16);
    this._addWall(0, ARENA_HEIGHT - 16, ARENA_WIDTH, 16);
    this._addWall(0, 0, 16, ARENA_HEIGHT);
    this._addWall(ARENA_WIDTH - 16, 0, 16, ARENA_HEIGHT);
  }

  _addWall(x, y, w, h) {
    const { Collider } = require('./ecs/components.js');
    const e = this.world.createEntity();
    const col = new Collider(0, true);
    col.isStatic = true;
    col.width = w;
    col.height = h;
    col.shape = 'aabb';
    col.layer = 'wall';
    this.world.addComponent(e, 'Position', { x: x + w / 2, y: y + h / 2 });
    this.world.addComponent(e, 'Collider', col);
    this.world.addComponent(e, 'Wall', { x, y, w, h });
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
        const x = Math.round(pos.x - sprite.width / 2);
        const y = Math.round(pos.y - sprite.height / 2);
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
```

- [ ] **Step 2: Implement `js/main.js`**

```javascript
import { Game } from './game.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);

let lastTime = 0;

function loop(currentTime) {
  const dt = Math.min((currentTime - lastTime) / 1000, 0.05);
  lastTime = currentTime;

  game.update(dt);
  game.render();

  requestAnimationFrame(loop);
}

requestAnimationFrame((time) => {
  lastTime = time;
  requestAnimationFrame(loop);
});
```

- [ ] **Step 3: Fix `_addWall` to use import instead of require**

Replace the `_addWall` method in `js/game.js` — swap `require('./ecs/components.js')` with a top-level import:

At the top of `js/game.js`, add:
```javascript
import { Position, Collider } from './ecs/components.js';
```

Replace `_addWall` method:
```javascript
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
```

- [ ] **Step 4: Verify in browser**

Open `http://localhost:3000` — should see a dark page. Hit `P` to toggle pause text. No console errors.

- [ ] **Step 5: Commit**

```bash
git add js/game.js js/main.js
git commit -m "feat: game loop, state machine skeleton, arena walls"
```

---

## Phase 3: Player + Combat

### Task 8: Player Entity + Movement

**Files:**
- Create: `js/ecs/systems/inputSystem.js`
- Create: `js/ecs/systems/movementSystem.js`
- Modify: `js/game.js` (add player creation + systems)

- [ ] **Step 1: Implement `js/ecs/systems/inputSystem.js`**

```javascript
export function inputSystem(game) {
  return function (world, dt) {
    const players = world.query(['InputReceiver', 'Velocity']);
    for (const eid of players) {
      const input = world.getComponent(eid, 'InputReceiver');
      const vel = world.getComponent(eid, 'Velocity');
      const perks = world.getComponent(eid, 'PerkModifier');
      const speedMult = perks ? perks.moveSpeedMultiplier : 1;
      const baseSpeed = 180;

      let mx = 0, my = 0;
      if (game.input.isDown('KeyW')) my -= 1;
      if (game.input.isDown('KeyS')) my += 1;
      if (game.input.isDown('KeyA')) mx -= 1;
      if (game.input.isDown('KeyD')) mx += 1;

      if (mx !== 0 || my !== 0) {
        const len = Math.sqrt(mx * mx + my * my);
        mx /= len;
        my /= len;
      }

      vel.vx = mx * baseSpeed * speedMult;
      vel.vy = my * baseSpeed * speedMult;

      input.moveX = mx;
      input.moveY = my;

      const pos = world.getComponent(eid, 'Position');
      input.aimX = game.input.mouseX - game.canvas.width / 2 + pos.x;
      input.aimY = game.input.mouseY - game.canvas.height / 2 + pos.y;
      input.shooting = game.input.mouseDown;

      const rot = world.getComponent(eid, 'Rotation');
      if (rot) {
        rot.angle = Math.atan2(input.aimY - pos.y, input.aimX - pos.x);
      }
    }
  };
}
```

- [ ] **Step 2: Implement `js/ecs/systems/movementSystem.js`**

```javascript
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
```

- [ ] **Step 3: Add player spawn + systems to `js/game.js`**

Add to the imports at the top of `js/game.js`:
```javascript
import {
  Position, Velocity, Rotation, Sprite, Health,
  Collider, InputReceiver, Weapon, PerkModifier
} from './ecs/components.js';
import { playerSprite } from './render/sprite.js';
import { inputSystem } from './ecs/systems/inputSystem.js';
import { movementSystem } from './ecs/systems/movementSystem.js';
```

In the `start()` method, after `this._setupArena()`, add:
```javascript
this._spawnPlayer();
this.world.addSystem('input', inputSystem(this));
this.world.addSystem('movement', movementSystem());
```

Add the `_spawnPlayer` method:
```javascript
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
```

- [ ] **Step 4: Verify in browser**

Open `http://localhost:3000`, click `Start` (or call `game.start()` in console for now). WASD should move the green player square. Mouse should aim (player rotates). No console errors.

- [ ] **Step 5: Commit**

```bash
git add js/ecs/systems/ js/game.js
git commit -m "feat: player entity with WASD movement and mouse aiming"
```

---

### Task 9: Weapons + Bullets + Physics Systems

**Files:**
- Create: `js/content/weapons.js`
- Create: `js/ecs/systems/weaponSystem.js`
- Create: `js/ecs/systems/physicsSystem.js`
- Modify: `js/game.js` (add systems)
- Modify: `tests.html` (add weapon test)

- [ ] **Step 1: Implement `js/content/weapons.js`**

```javascript
export const WEAPONS = {
  pistol: {
    name: 'Pistol',
    fireRate: 250,
    damage: 10,
    spread: 3,
    bulletsPerShot: 1,
    bulletSpeed: 500,
    magSize: Infinity,
    reloadTime: 0,
    knockback: 80,
    pierce: 0,
    bulletType: 'normal',
    explosionRadius: 0,
    auto: false,
  },
  shotgun: {
    name: 'Shotgun',
    fireRate: 700,
    damage: 6,
    spread: 18,
    bulletsPerShot: 5,
    bulletSpeed: 450,
    magSize: 6,
    reloadTime: 1500,
    knockback: 160,
    pierce: 0,
    bulletType: 'normal',
    explosionRadius: 0,
    auto: false,
  },
  smg: {
    name: 'SMG',
    fireRate: 80,
    damage: 6,
    spread: 12,
    bulletsPerShot: 1,
    bulletSpeed: 550,
    magSize: 30,
    reloadTime: 1500,
    knockback: 50,
    pierce: 0,
    bulletType: 'normal',
    explosionRadius: 0,
    auto: true,
  },
  rifle: {
    name: 'Rifle',
    fireRate: 400,
    damage: 40,
    spread: 1,
    bulletsPerShot: 1,
    bulletSpeed: 700,
    magSize: 8,
    reloadTime: 1500,
    knockback: 120,
    pierce: 1,
    bulletType: 'normal',
    explosionRadius: 0,
    auto: false,
  },
  rocket: {
    name: 'Rocket Launcher',
    fireRate: 1200,
    damage: 150,
    spread: 0,
    bulletsPerShot: 1,
    bulletSpeed: 300,
    magSize: 3,
    reloadTime: 1500,
    knockback: 200,
    pierce: 0,
    bulletType: 'rocket',
    explosionRadius: 80,
    auto: false,
  },
};

export function getWeapon(id) {
  return WEAPONS[id] || WEAPONS.pistol;
}
```

- [ ] **Step 2: Implement `js/ecs/systems/weaponSystem.js`**

```javascript
import { getWeapon } from '../../content/weapons.js';
import {
  Position, Velocity, Rotation, Sprite, Collider, Projectile
} from '../components.js';
import { bulletSprite, rocketSprite } from '../../render/sprite.js';
import { emitMuzzleFlash } from '../../render/particles.js';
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

          world.addComponent(bid, 'Lifetime', { time: 2 });
        }

        emitMuzzleFlash(game.particles, pos.x + dx * 18, pos.y + dy * 18, dx, dy);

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
```

- [ ] **Step 3: Implement `js/ecs/systems/physicsSystem.js`**

```javascript
import { circleCircle, circleAABB, SpatialGrid } from '../../physics/engine.js';

export function physicsSystem() {
  const grid = new SpatialGrid(64);

  return function (world, dt) {
    grid.clear();

    const colliders = world.query(['Position', 'Collider']);
    const entities = [];

    for (const eid of colliders) {
      const pos = world.getComponent(eid, 'Position');
      const col = world.getComponent(eid, 'Collider');
      const r = col.shape === 'aabb'
        ? Math.max(col.width, col.height) / 2
        : col.radius;

      const entry = {
        eid,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        radius: col.radius,
        isStatic: col.isStatic,
        rest: col.rest,
        friction: col.friction,
        knockbackFactor: col.knockbackFactor,
        shape: col.shape || 'circle',
        wall: world.getComponent(eid, 'Wall'),
      };

      const vel = world.getComponent(eid, 'Velocity');
      if (vel) {
        entry.vx = vel.vx;
        entry.vy = vel.vy;
      }

      entities.push(entry);
      grid.insert(eid, pos.x, pos.y, r);
    }

    const entityMap = new Map();
    for (const entry of entities) entityMap.set(entry.eid, entry);

    const checked = new Set();

    for (const a of entities) {
      const aR = a.shape === 'aabb'
        ? Math.max(a.wall.w, a.wall.h) / 2
        : a.radius;
      const nearby = grid.queryNear(a.x, a.y, aR + 80);

      for (const bEid of nearby) {
        if (bEid === a.eid) continue;
        const pairKey = a.eid < bEid ? `${a.eid}:${bEid}` : `${bEid}:${a.eid}`;
        if (checked.has(pairKey)) continue;
        checked.add(pairKey);

        const b = entityMap.get(bEid);
        if (!b) continue;

        let collision = null;

        if (a.shape === 'circle' && b.shape === 'circle') {
          collision = circleCircle(a.x, a.y, a.radius, b.x, b.y, b.radius);
        } else if (a.shape === 'circle' && b.shape === 'aabb') {
          collision = circleAABB(a.x, a.y, a.radius, b.wall.x, b.wall.y, b.wall.w, b.wall.h);
        } else if (a.shape === 'aabb' && b.shape === 'circle') {
          collision = circleAABB(b.x, b.y, b.radius, a.wall.x, a.wall.y, a.wall.w, a.wall.h);
          if (collision) {
            collision.nx = -collision.nx;
            collision.ny = -collision.ny;
          }
        }

        if (collision) {
          circleResolve(a, b, collision);
        }
      }
    }

    for (const entry of entities) {
      const vel = world.getComponent(entry.eid, 'Velocity');
      if (vel && !entry.isStatic) {
        vel.vx = entry.vx;
        vel.vy = entry.vy;
      }
    }
  };
}

function circleResolve(a, b, collision) {
  if (!collision) return;
  const { nx, ny, depth } = collision;
  const aStatic = a.isStatic;
  const bStatic = b.isStatic;
  if (aStatic && bStatic) return;

  if (!aStatic && !bStatic) {
    a.x -= nx * depth * 0.5;
    a.y -= ny * depth * 0.5;
    b.x += nx * depth * 0.5;
    b.y += ny * depth * 0.5;
  } else if (aStatic) {
    b.x += nx * depth;
    b.y += ny * depth;
  } else {
    a.x -= nx * depth;
    a.y -= ny * depth;
  }
}
```

- [ ] **Step 4: Add `Lifetime` component to `js/ecs/components.js`**

Add to end of file:
```javascript
export class Lifetime {
  constructor(time = 2) {
    this.time = time;
  }
}
```

- [ ] **Step 5: Register new systems in `js/game.js`**

Add imports:
```javascript
import { weaponSystem } from './ecs/systems/weaponSystem.js';
import { physicsSystem } from './ecs/systems/physicsSystem.js';
```

In `start()`, after the existing `addSystem` calls, add:
```javascript
this.world.addSystem('physics', physicsSystem());
this.world.addSystem('weapon', weaponSystem(this));
```

- [ ] **Step 6: Verify in browser**

Open `http://localhost:3000`, start game. Click to shoot yellow bullet squares from the player. Bullets should fly in aim direction and disappear after 2 seconds. Player should be blocked by arena walls.

- [ ] **Step 7: Commit**

```bash
git add js/content/weapons.js js/ecs/systems/weaponSystem.js js/ecs/systems/physicsSystem.js js/game.js js/ecs/components.js
git commit -m "feat: weapon system with all 5 weapons, bullet spawning, physics collisions"
```

---

### Task 10: Shambler Enemy + AI + Damage

**Files:**
- Create: `js/content/enemies.js`
- Create: `js/ecs/systems/aiSystem.js`
- Create: `js/ecs/systems/damageSystem.js`
- Modify: `js/game.js`

- [ ] **Step 1: Implement `js/content/enemies.js`**

```javascript
export const ENEMY_TYPES = {
  shambler: {
    hp: 30,
    speed: 50,
    radius: 10,
    color: '#6a6',
    damage: 10,
    attackRange: 24,
    attackCooldown: 1.0,
    knockbackResist: 1.0,
    xp: 1,
    score: 1,
    spriteType: 'shambler',
    drops: ['xp'],
  },
  runner: {
    hp: 15,
    speed: 100,
    radius: 8,
    color: '#8a4',
    damage: 8,
    attackRange: 20,
    attackCooldown: 0.8,
    knockbackResist: 1.2,
    xp: 2,
    score: 2,
    spriteType: 'runner',
    drops: ['xp'],
  },
  brute: {
    hp: 90,
    speed: 30,
    radius: 14,
    color: '#463',
    damage: 20,
    attackRange: 28,
    attackCooldown: 1.5,
    knockbackResist: 0.3,
    xp: 5,
    score: 5,
    spriteType: 'brute',
    drops: ['xp', 'health'],
  },
  spitter: {
    hp: 20,
    speed: 45,
    radius: 9,
    color: '#a8c',
    damage: 12,
    attackRange: 200,
    attackCooldown: 2.5,
    knockbackResist: 1.0,
    xp: 3,
    score: 3,
    spriteType: 'spitter',
    drops: ['xp', 'ammo'],
    ranged: true,
    projectileSpeed: 250,
  },
  exploder: {
    hp: 10,
    speed: 65,
    radius: 8,
    color: '#c44',
    damage: 40,
    attackRange: 64,
    attackCooldown: 0.1,
    knockbackResist: 1.5,
    xp: 3,
    score: 4,
    spriteType: 'exploder',
    drops: ['xp'],
    explosiveDeath: true,
    explosionDamage: 40,
    explosionRadius: 64,
    warningTimer: 1.0,
  },
};

export function getEnemyType(type) {
  return ENEMY_TYPES[type] || ENEMY_TYPES.shambler;
}
```

- [ ] **Step 2: Implement `js/ecs/systems/aiSystem.js`**

```javascript
import { getEnemyType } from '../../content/enemies.js';
import {
  Position, Velocity, Health, AI, Collider, Projectile
} from '../components.js';
import { distance, normalize } from '../../utils/math.js';

export function aiSystem(game) {
  return function (world, dt) {
    const playerPos = game.playerId >= 0
      ? world.getComponent(game.playerId, 'Position')
      : null;
    if (!playerPos) return;

    const enemies = world.query(['Position', 'AI', 'Collider']);
    const cryoQuery = world.query(['CryoEffect']);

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

      if (ai.type === 'exploder') {
        if (dist <= def.attackRange) {
          handleExploderDeath(world, eid, pos, def, game);
          continue;
        }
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
        if (vel) { vel.vx *= 0.5; vel.vy *= 0.5; }
      }
    }
  };
}

function applyMeleeAttack(world, enemyEid, game) {
  if (game.playerId < 0) return;
  const ai = world.getComponent(enemyEid, 'AI');
  const playerHealth = world.getComponent(game.playerId, 'Health');
  const perks = world.getComponent(game.playerId, 'PerkModifier');
  if (!playerHealth) return;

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
  if (!playerHealth) return;

  const dmg = Math.max(1, def.explosionDamage - (perks ? perks.armor : 0));
  playerHealth.hp -= dmg;

  world.queueDestruction(eid);
  game.kills++;
  game.score += 1;
}
```

- [ ] **Step 3: Implement `js/ecs/systems/damageSystem.js`**

```javascript
import { circleCircle } from '../../physics/engine.js';
import {
  Position, Pickup, Health, Projectile, Collider, Velocity, ScoreValue, CryoEffect
} from '../components.js';
import { emitBlood, emitExplosion } from '../../render/particles.js';
import { normalize } from '../../utils/math.js';

export function damageSystem(game) {
  return function (world, dt) {
    const bullets = world.query(['Position', 'Projectile', 'Collider']);
    const targets = world.query(['Position', 'Collider']);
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
          let dmg = proj.damage;
          const perks = world.getComponent(game.playerId, 'PerkModifier');
          if (perks && perks.critChance > 0 && Math.random() < perks.critChance) {
            dmg *= 2;
          }
          health.hp -= dmg;

          emitBlood(game.particles, tPos.x, tPos.y, hit.nx, hit.ny);

          const vel = world.getComponent(tEid, 'Velocity');
          if (vel && proj.knockback) {
            vel.vx += hit.nx * proj.knockback * (tCol.knockbackFactor || 1);
            vel.vy += hit.ny * proj.knockback * (tCol.knockbackFactor || 1);
          }

          if (proj.cryoSlow > 0 && proj.cryoDuration > 0) {
            let cryo = world.getComponent(tEid, 'CryoEffect');
            if (cryo) {
              cryo.timer = proj.cryoDuration;
            } else {
              world.addComponent(tEid, 'CryoEffect', new CryoEffect(1 - proj.cryoSlow, proj.cryoDuration));
            }
          }

          if (proj.explosionRadius > 0) {
            emitExplosion(game.particles, bPos.x, bPos.y);
            applyExplosionDamage(world, bPos, proj.explosionRadius, 20, bEid, game);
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
        game.kills++;
        game.score += sv ? sv.points : 1;
        emitBlood(game.particles, pos.x, pos.y, 0, -1);
        spawnXPOrb(world, pos.x, pos.y, sv ? sv.points : 1, game);
        handleEnemyDrops(world, eid, pos, game);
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

function applyExplosionDamage(world, centerPos, radius, damage, sourceEid, game) {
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

function spawnXPOrb(world, x, y, amount, game) {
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

function handleEnemyDrops(world, eid, pos, game) {}
```

- [ ] **Step 4: Register AI + Damage systems in `js/game.js`**

Add imports:
```javascript
import { aiSystem } from './ecs/systems/aiSystem.js';
import { damageSystem } from './ecs/systems/damageSystem.js';
```

In `start()`, after existing systems:
```javascript
this.world.addSystem('ai', aiSystem(this));
this.world.addSystem('damage', damageSystem(this));
```

- [ ] **Step 5: Add a test zombie spawner to `js/game.js` for verification**

Add to the end of `start()`:
```javascript
this._spawnShambler();
```

Add method:
```javascript
_spawnShambler() {
  const { getEnemyType } = await import('./content/enemies.js');
  return;
}
```

Actually, for simplicity, hardcode one shambler spawn for testing:
```javascript
_spawnShambler() {
  const def = { hp: 30, speed: 50, radius: 10, damage: 10, attackRange: 24, attackCooldown: 1.0, knockbackResist: 1.0 };
  const id = this.world.createEntity();
  this.world.addComponent(id, 'Position', new Position(ARENA_WIDTH / 2 + 150, ARENA_HEIGHT / 2));
  this.world.addComponent(id, 'Velocity', new Velocity());
  this.world.addComponent(id, 'Rotation', new Rotation());
  this.world.addComponent(id, 'Health', new Health(def.hp));
  this.world.addComponent(id, 'Sprite', {
    draw: () => {
      const { zombieSprite } = require('./render/sprite.js');
      return zombieSprite('shambler');
    },
    width: 20, height: 20,
  });
  const col = new Collider(def.radius, false);
  col.knockbackFactor = def.knockbackResist;
  this.world.addComponent(id, 'Collider', col);
  this.world.addComponent(id, 'AI', new AI('shambler', def.speed));
  this.world.addComponent(id, 'ScoreValue', new ScoreValue(1));
}
```

Note: Replace `require` in the sprite draw with imported `zombieSprite`. Add to top of game.js imports:
```javascript
import { zombieSprite } from './render/sprite.js';
```

And update the draw function:
```javascript
draw: () => zombieSprite('shambler'),
```

- [ ] **Step 6: Verify in browser**

Open `http://localhost:3000`, start game. A green zombie should spawn to the right of center and walk toward the player. When it reaches the player, it should damage and push them. Shooting it should knock it back and eventually kill it (3 pistol shots = 30 damage = dead).

- [ ] **Step 7: Commit**

```bash
git add js/content/enemies.js js/ecs/systems/aiSystem.js js/ecs/systems/damageSystem.js js/game.js
git commit -m "feat: shambler enemy AI, damage system with knockback and crit"
```

---

## Phase 4: Game Flow

### Task 11: Wave System + Game State Machine

**Files:**
- Create: `js/content/loot.js`
- Create: `js/ecs/systems/pickupSystem.js`
- Modify: `js/game.js`

- [ ] **Step 1: Implement enemy spawning logic in `js/game.js`**

Add wave state to the Game constructor:
```javascript
this.waveZombiesRemaining = 0;
this.waveSpawned = 0;
this.waveTotal = 0;
this.waveSpawnTimer = 0;
this.waveTransitionTimer = 0;
this.waveSubState = 'transition';
```

Add `_startNextWave()` method:
```javascript
_startNextWave() {
  this.wave++;
  this.waveSubState = 'active';

  const isBossWave = this.wave % 5 === 0;
  if (isBossWave) {
    this.waveTotal = 5 + Math.floor(this.wave / 5) * 3;
  } else {
    this.waveTotal = 5 + this.wave * 3;
  }
  this.waveZombiesRemaining = this.waveTotal;
  this.waveSpawned = 0;
  this.waveSpawnTimer = 0;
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
```

- [ ] **Step 2: Add `_spawnEnemy(type)` method**

```javascript
_spawnEnemy(type) {
  const def = getEnemyType(type);
  const hpScale = 1 + Math.min(1, this.wave * 0.05);
  const spdScale = 1 + Math.min(0.3, this.wave * 0.015);
  const hp = Math.round(def.hp * hpScale);

  const edge = Math.floor(Math.random() * 4);
  let x; let y = 0;
  const margin = 40;
  if (edge === 0) { x = randomRange(margin, ARENA_WIDTH - margin); y = margin; }
  else if (edge === 1) { x = randomRange(margin, ARENA_WIDTH - margin); y = ARENA_HEIGHT - margin; }
  else if (edge === 2) { x = margin; y = randomRange(margin, ARENA_HEIGHT - margin); }
  else { x = ARENA_WIDTH - margin; y = randomRange(margin, ARENA_HEIGHT - margin); }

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
  this.world.addComponent(id, 'AI', new AI(type, def.speed * spdScale));
  this.world.addComponent(id, 'ScoreValue', new ScoreValue(def.score));

  const ai = this.world.getComponent(id, 'AI');
  ai.attackDamage = def.damage;
  ai.attackRange = def.attackRange;
  ai.attackCooldown = def.attackCooldown;
}
```

Add these imports to `js/game.js`:
```javascript
import { getEnemyType } from './content/enemies.js';
import { zombieSprite } from './render/sprite.js';
import { randomRange } from './utils/math.js';
```

- [ ] **Step 3: Wire waves into update() in `js/game.js`**

In the `update()` method, inside the `if (this.state === 'playing')` block, add:
```javascript
this._updateWaves(dt);
```

Also, after the damage system detects a wave is cleared, transition:
In `_updateWaves`, add at the end:
```javascript
if (this.waveSpawned >= this.waveTotal && this.waveZombiesRemaining <= 0) {
  this.waveSubState = 'transition';
  this.waveTransitionTimer = 3;
}
```

Update the damage system to decrement `waveZombiesRemaining` when a zombie dies. In `js/ecs/systems/damageSystem.js`, inside the dead enemies loop:
```javascript
game.waveZombiesRemaining = Math.max(0, game.waveZombiesRemaining - 1);
```

- [ ] **Step 4: Implement `js/ecs/systems/pickupSystem.js`**

```javascript
import { Position, Pickup, Health, PerkModifier, Weapon } from '../components.js';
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
          const attractSpeed = 250;
          const vel = world.getComponent(eid, 'Velocity');
          if (vel) {
            vel.vx = (dx / len) * attractSpeed;
            vel.vy = (dy / len) * attractSpeed;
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
  if (pickup.type === 'xp') {
    game.xp = (game.xp || 0) + pickup.value;
    checkLevelUp(game);
  } else if (pickup.type === 'health') {
    const health = world.getComponent(game.playerId, 'Health');
    if (health) {
      health.hp = Math.min(health.maxHp, health.hp + 25);
    }
  }
}

function checkLevelUp(game) {
  const xpForLevel = (game.level + 1) * 10;
  if (game.xp >= xpForLevel) {
    game.xp -= xpForLevel;
    game.level++;
    game.state = 'perkSelection';
    game._generatePerkChoices();
  }
}
```

Register in game.js:
```javascript
import { pickupSystem } from './ecs/systems/pickupSystem.js';
```
Add to systems in `start()`:
```javascript
this.world.addSystem('pickup', pickupSystem(this));
```

- [ ] **Step 5: Verify in browser**

Start game. Wave 1 begins after 3 seconds, 5 shamblers spawn from edges progressively. Killing them drops cyan XP orbs that fly toward the player. After all are killed, "Wave 2" starts after a breather.

- [ ] **Step 6: Commit**

```bash
git add js/game.js js/ecs/systems/pickupSystem.js js/content/loot.js
git commit -m "feat: wave system with enemy spawning, XP pickups, wave transitions"
```

---

### Task 12: XP, Leveling, Perks

**Files:**
- Create: `js/content/perks.js`
- Modify: `js/game.js`

- [ ] **Step 1: Implement `js/content/perks.js`**

```javascript
export const PERKS = [
  { id: 'damage', name: 'Damage Up', maxTier: 5, desc: (t) => `+15% weapon damage (tier ${t}/5)` },
  { id: 'fireRate', name: 'Fire Rate Up', maxTier: 5, desc: (t) => `+12% fire rate (tier ${t}/5)` },
  { id: 'moveSpeed', name: 'Move Speed', maxTier: 4, desc: (t) => `+15% move speed (tier ${t}/4)` },
  { id: 'maxHealth', name: 'Max Health', maxTier: 5, desc: (t) => `+25 HP and heal (tier ${t}/5)` },
  { id: 'armor', name: 'Armor', maxTier: 4, desc: (t) => `-3 damage taken (tier ${t}/4)` },
  { id: 'regen', name: 'Regeneration', maxTier: 3, desc: (t) => `+1 HP/sec (tier ${t}/3)` },
  { id: 'magnet', name: 'Magnetism', maxTier: 3, desc: (t) => `+60px pickup radius (tier ${t}/3)` },
  { id: 'crit', name: 'Crit Chance', maxTier: 4, desc: (t) => `+10% crit chance (tier ${t}/4)` },
  { id: 'pierce', name: 'Piercing Shots', maxTier: 3, desc: (t) => `+1 enemy pierced (tier ${t}/3)` },
  { id: 'cryo', name: 'Cryo Rounds', maxTier: 3, desc: (t) => `-30% enemy speed on hit (tier ${t}/3)` },
  { id: 'explosive', name: 'Explosive Rounds', maxTier: 2, desc: (t) => `+40px explosion radius (tier ${t}/2)` },
  { id: 'dash', name: 'Dash', maxTier: 3, desc: (t) => t === 1 ? 'Unlock dash (Shift)' : `-0.5s cooldown (tier ${t}/3)` },
];

export function getRandomPerkChoices(currentTiers) {
  const eligible = PERKS.filter((p) => (currentTiers[p.id] || 0) < p.maxTier);
  const shuffled = eligible.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}

export function applyPerk(perkId, perks) {
  switch (perkId) {
    case 'damage': perks.damageMultiplier += 0.15; break;
    case 'fireRate': perks.fireRateMultiplier += 0.12; break;
    case 'moveSpeed': perks.moveSpeedMultiplier += 0.15; break;
    case 'maxHealth': perks.maxHpBonus += 25; break;
    case 'armor': perks.armor += 3; break;
    case 'regen': perks.regenPerSec += 1; break;
    case 'magnet': perks.magnetRadius += 60; break;
    case 'crit': perks.critChance += 0.10; break;
    case 'pierce': perks.pierceBonus += 1; break;
    case 'cryo':
      perks.cryoSlow = Math.min(0.9, perks.cryoSlow + 0.3);
      perks.cryoDuration = 2;
      break;
    case 'explosive': perks.explosionRadius += 40; break;
    case 'dash':
      perks.dashUnlocked = true;
      perks.dashCooldown = Math.max(1.5, 3 - (perks.dashCooldown < 3 ? 0.5 : 0));
      break;
  }
}
```

- [ ] **Step 2: Add perk state + methods to `js/game.js`**

Add to constructor:
```javascript
this.level = 1;
this.xp = 0;
this.perkTiers = {};
this.perkChoices = [];
```

Add to `_spawnPlayer()`, after creating PerkModifier:
```javascript
this.level = 1;
this.xp = 0;
this.perkTiers = {};
```

Add methods:
```javascript
_generatePerkChoices() {
  const { getRandomPerkChoices } = await import('./content/perks.js');
  this.perkChoices = getRandomPerkChoices(this.perkTiers);
}

_selectPerk(index) {
  const perk = this.perkChoices[index];
  if (!perk) return;
  const perks = this.world.getComponent(this.playerId, 'PerkModifier');
  const { applyPerk } = await import('./content/perks.js');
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
```

Note: Convert `_generatePerkChoices` and `_selectPerk` to use synchronous imports (imported at top-level, no dynamic import needed):

```javascript
_generatePerkChoices() {
  this.perkChoices = getRandomPerkChoices(this.perkTiers);
}

_selectPerk(index) {
  const perk = this.perkChoices[index];
  if (!perk) return;
  const perks = this.world.getComponent(this.playerId, 'PerkModifier');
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
```

- [ ] **Step 3: Add regen system update**

In `update()`, inside the playing block, add:
```javascript
if (this.playerId >= 0) {
  const perks = this.world.getComponent(this.playerId, 'PerkModifier');
  const health = this.world.getComponent(this.playerId, 'Health');
  if (perks && health && perks.regenPerSec > 0) {
    health.hp = Math.min(health.maxHp, health.hp + perks.regenPerSec * dt);
  }
}
```

- [ ] **Step 4: Verify in browser**

Start game, kill enough zombies to level up. Game should pause and show perk choices (console output for now). Call `game._selectPerk(0)` to pick the first perk. Game resumes with the perk applied.

- [ ] **Step 5: Commit**

```bash
git add js/content/perks.js js/game.js
git commit -m "feat: XP leveling system with 12 stackable perks"
```

---

### Task 13: Score, Game Over, Leaderboard

**Files:**
- Create: `js/utils/storage.js`
- Create: `js/ui/leaderboard.js`
- Modify: `js/game.js`

- [ ] **Step 1: Implement `js/utils/storage.js`**

```javascript
const STORAGE_KEY = 'zombie_survival_scores';

export function saveScore(entry) {
  const scores = getScores();
  scores.push(entry);
  scores.sort((a, b) => b.score - a.score);
  const top10 = scores.slice(0, 10);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(top10));
  } catch (e) {}
  return top10;
}

export function getScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}
```

- [ ] **Step 2: Implement `js/ui/leaderboard.js`**

```javascript
import { saveScore, getScores } from '../utils/storage.js';

export function showGameOver(game) {
  const uiLayer = document.getElementById('ui-layer');
  uiLayer.innerHTML = '';

  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(0,0,0,0.85);color:#fff;font-family:monospace;';

  const title = document.createElement('h1');
  title.textContent = 'GAME OVER';
  title.style.cssText = 'font-size:48px;color:#f44;margin-bottom:16px;';
  container.appendChild(title);

  const stats = document.createElement('div');
  stats.style.cssText = 'font-size:18px;margin-bottom:24px;text-align:center;line-height:2;';
  stats.innerHTML = `Score: ${game.score}<br>Wave: ${game.wave}<br>Kills: ${game.kills}`;
  container.appendChild(stats);

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.placeholder = 'Enter your name';
  nameInput.maxLength = 16;
  nameInput.style.cssText = 'font-size:18px;padding:8px 12px;margin-bottom:16px;text-align:center;font-family:monospace;background:#222;color:#fff;border:1px solid #555;';
  container.appendChild(nameInput);

  const saveBtn = document.createElement('button');
  saveBtn.textContent = 'Save Score';
  saveBtn.style.cssText = 'font-size:16px;padding:10px 24px;margin-bottom:16px;cursor:pointer;font-family:monospace;background:#4a7;color:#fff;border:none;';
  saveBtn.onclick = () => {
    const name = nameInput.value.trim() || 'Anonymous';
    saveScore({
      name,
      score: game.score,
      wave: game.wave,
      kills: game.kills,
      date: new Date().toISOString().slice(0, 10),
    });
    nameInput.disabled = true;
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saved!';
    updateBoard(board);
  };
  container.appendChild(saveBtn);

  const board = document.createElement('div');
  board.style.cssText = 'font-size:14px;margin-bottom:24px;text-align:left;';
  updateBoard(board);
  container.appendChild(board);

  const replayBtn = document.createElement('button');
  replayBtn.textContent = 'Play Again';
  replayBtn.style.cssText = 'font-size:18px;padding:12px 32px;cursor:pointer;font-family:monospace;background:#08f;color:#fff;border:none;';
  replayBtn.onclick = () => {
    uiLayer.innerHTML = '';
    game.start();
  };
  container.appendChild(replayBtn);

  uiLayer.appendChild(container);
}

function updateBoard(board) {
  const scores = getScores();
  board.innerHTML = '<h3 style="margin-bottom:8px">High Scores</h3>' +
    (scores.length === 0 ? '<p>No scores yet</p>' :
      scores.map((s, i) =>
        `${i + 1}. ${s.name} — ${s.score} (Wave ${s.wave}, ${s.kills} kills)`
      ).join('<br>')
    );
}
```

- [ ] **Step 3: Wire game over state into `js/game.js`**

Add import:
```javascript
import { showGameOver } from './ui/leaderboard.js';
```

In `update()`, add at the end (after the state checks):
```javascript
if (this.state === 'gameover' && !this._gameOverShown) {
  this._gameOverShown = true;
  showGameOver(this);
}
```

Also in `start()`:
```javascript
this._gameOverShown = false;
document.getElementById('ui-layer').innerHTML = '';
```

- [ ] **Step 4: Verify in browser**

Start game, let zombies kill the player. Game Over screen appears with score, wave, kills. Enter name, save, see high scores. Click Play Again to restart.

- [ ] **Step 5: Commit**

```bash
git add js/utils/storage.js js/ui/leaderboard.js js/game.js
git commit -m "feat: game over screen with scoring and persistent leaderboard"
```

---

## Phase 5: Content Expansion

### Task 14: Additional Weapons (Shotgun, SMG, Rifle, Rocket)

**Files:**
- Modify: `js/game.js` (weapon slots, picking up weapons)
- Modify: `js/ecs/systems/weaponSystem.js` (multi-weapon support)
- Create: `js/content/loot.js` (drop tables)

- [ ] **Step 1: Implement `js/content/loot.js`**

```javascript
export function rollEnemyDrop(type, wave) {
  if (type === 'brute') {
    if (Math.random() < 0.15) return { type: 'health', value: 25 };
  }
  if (type === 'spitter' || type === 'shambler') {
    if (Math.random() < 0.1) return { type: 'ammo' };
  }
  return null;
}

export function rollBossDrop() {
  const weapons = ['shotgun', 'smg', 'rifle', 'rocket'];
  return { type: 'weapon', weaponId: weapons[Math.floor(Math.random() * weapons.length)] };
}

export function rollWeaponDrop(wave) {
  if (wave < 3) return null;
  if (Math.random() < 0.05 + wave * 0.005) {
    const weapons = ['shotgun', 'smg', 'rifle', 'rocket'];
    return { type: 'weapon', weaponId: weapons[Math.floor(Math.random() * weapons.length)] };
  }
  return null;
}
```

- [ ] **Step 2: Add weapon slot system to player**

In `js/game.js`, add to constructor:
```javascript
this.weaponSlots = ['pistol'];
this.activeSlot = 0;
```

In `_spawnPlayer()`:
```javascript
this.weaponSlots = ['pistol'];
this.activeSlot = 0;
```

Add weapon switch to `update()`:
```javascript
if (this.input.justPressed('Digit1') && this.weaponSlots.length >= 1) {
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

_updatePlayerWeapon() {
  const weapon = this.world.getComponent(this.playerId, 'Weapon');
  weapon.weaponId = this.weaponSlots[this.activeSlot];
  const def = getWeapon(weapon.weaponId);
  weapon.maxMagazine = def.magSize;
  weapon.magazine = def.magSize;
  weapon.reloading = false;
}

_manualReload() {
  const weapon = this.world.getComponent(this.playerId, 'Weapon');
  if (weapon.weaponId === 'pistol') return;
  if (weapon.reloading) return;
  const def = getWeapon(weapon.weaponId);
  weapon.reloading = true;
  weapon.reloadTimer = def.reloadTime;
}
```

- [ ] **Step 3: Wire loot drops into the damage system**

In `js/ecs/systems/damageSystem.js`, update `handleEnemyDrops`:
```javascript
function handleEnemyDrops(world, eid, pos, game) {
  const ai = world.getComponent(eid, 'AI');
  if (!ai) return;
  const enemyDef = getEnemyType(ai.type);

  const drop = rollEnemyDrop(ai.type, game.wave);
  if (drop) {
    spawnDrop(world, pos.x, pos.y, drop);
  }
}
```

Add import:
```javascript
import { getEnemyType } from '../../content/enemies.js';
import { rollEnemyDrop } from '../../content/loot.js';
```

Add `spawnDrop`:
```javascript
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
    world.addComponent(eid, 'Pickup', new Pickup('health', drop.value));
  } else if (drop.type === 'weapon') {
    world.addComponent(eid, 'Pickup', new Pickup('weapon', 1));
    world.addComponent(eid, 'WeaponDrop', { weaponId: drop.weaponId });
  }
}
```

- [ ] **Step 4: Handle weapon pickup in pickupSystem.js**

Add weapon drop handling:
```javascript
import { WeaponDrop } from '../components.js';

// inside the pickup processing:
if (pickup.type === 'weapon') {
  const drop = world.getComponent(eid, 'WeaponDrop');
  if (drop) {
    const weaponId = drop.weaponId;
    if (!game.weaponSlots.includes(weaponId)) {
      if (game.weaponSlots.length < 3) {
        game.weaponSlots.push(weaponId);
      } else {
        game.weaponSlots[game.activeSlot === 0 ? 1 : 0] = weaponId;
      }
    }
  }
}
```

Add `WeaponDrop` to components.js:
```javascript
export class WeaponDrop {
  constructor(weaponId) {
    this.weaponId = weaponId;
  }
}
```

- [ ] **Step 5: Verify in browser**

Kill a brute — small chance of red health orb dropping. Weapon drops appear as white orbs. Picking up a weapon adds it to slots 1/2. Switch with 1/2 keys. R to reload non-pistol weapons.

- [ ] **Step 6: Commit**

```bash
git add js/content/loot.js js/ecs/systems/damageSystem.js js/ecs/systems/pickupSystem.js js/ecs/components.js js/game.js
git commit -m "feat: loot drops, weapon slots, weapon switching and reload"
```

---

### Task 15: Additional Enemies (Runner, Brute, Spitter, Exploder)

**Files:**
- Modify: `js/ecs/systems/aiSystem.js` (spitter ranged, exploder death)
- Modify: `js/game.js` (remove test shambler)

Tasks 10-11 already wired up the spawning and wave system. The enemy data definitions in `js/content/enemies.js` already include Runner, Brute, Spitter, and Exploder. The wave spawner in `_pickEnemyType` already gates them by wave number.

- [ ] **Step 1: Handle Spitter ranged AI**

In `aiSystem.js`, the `def.ranged` check already calls `spawnEnemyProjectile`. Verify this works by checking that spitters stop at their 200px range and lob acid at the player.

- [ ] **Step 2: Handle Exploder AI**

In `aiSystem.js`, the exploder case checks `dist <= def.attackRange` and calls `handleExploderDeath`. Verify by playing — exploders should rush in and blow up when close.

- [ ] **Step 3: Remove the test `_spawnShambler()` call from `start()`**

Remove the `_spawnShambler()` call and method from `js/game.js`. All enemies now spawn from the wave system.

- [ ] **Step 4: Implement dash ability**

Add to `update()` in `js/game.js`:
```javascript
if (this.input.justPressed('ShiftLeft') || this.input.justPressed('ShiftRight')) {
  this._tryDash();
}
```

Add method:
```javascript
_tryDash() {
  const perks = this.world.getComponent(this.playerId, 'PerkModifier');
  if (!perks || !perks.dashUnlocked) return;
  if (this._dashCooldown > 0) return;

  const vel = this.world.getComponent(this.playerId, 'Velocity');
  const input = this.world.getComponent(this.playerId, 'InputReceiver');
  const dir = normalize(input.moveX || 0, input.moveY || 0);
  if (dir.x === 0 && dir.y === 0) {
    const rot = this.world.getComponent(this.playerId, 'Rotation');
    dir.x = Math.cos(rot.angle);
    dir.y = Math.sin(rot.angle);
  }

  vel.vx = dir.x * 600;
  vel.vy = dir.y * 600;
  this._dashCooldown = perks.dashCooldown;
  this._dashInvuln = 0.2;

  const health = this.world.getComponent(this.playerId, 'Health');
  if (health) health.invulnTimer = 0.2;
}
```

Add to constructor:
```javascript
this._dashCooldown = 0;
this._dashInvuln = 0;
```

Add to `update()` in the playing block:
```javascript
this._dashCooldown = Math.max(0, this._dashCooldown - dt);
this._dashInvuln = Math.max(0, this._dashInvuln - dt);
```

- [ ] **Step 5: Verify in browser**

All 5 enemy types now work in waves. Runners are fast and fragile. Brutes are slow tanks. Spitters lob acid. Exploders rush and glow before detonating. Dash works after picking the perk.

- [ ] **Step 6: Commit**

```bash
git add js/ecs/systems/aiSystem.js js/game.js
git commit -m "feat: all 5 enemy types active, dash ability"
```

---

### Task 16: Boss System

**Files:**
- Create: `js/content/bosses.js`
- Modify: `js/game.js` (boss wave spawning)
- Modify: `js/ecs/systems/aiSystem.js` (boss AI phases)

- [ ] **Step 1: Implement `js/content/bosses.js`**

```javascript
export const BOSSES = {
  abomination: {
    name: 'The Abomination',
    hp: 800,
    speed: 35,
    radius: 24,
    damage: 25,
    attackRange: 60,
    attackCooldown: 2.0,
    knockbackResist: 0.2,
    score: 500,
    xp: 20,
    phases: ['chase', 'slam', 'spawn'],
    phaseTimers: { chase: 5, slam: 2, spawn: 8 },
  },
  hiveQueen: {
    name: 'Hive Queen',
    hp: 600,
    speed: 50,
    radius: 20,
    damage: 15,
    attackRange: 180,
    attackCooldown: 3.5,
    knockbackResist: 0.4,
    score: 500,
    xp: 20,
    phases: ['chase', 'summon', 'acidPool'],
    phaseTimers: { chase: 4, summon: 3, acidPool: 5 },
  },
  plagueBearer: {
    name: 'Plague Bearer',
    hp: 700,
    speed: 40,
    radius: 18,
    damage: 10,
    attackRange: 96,
    attackCooldown: 8.0,
    knockbackResist: 0.3,
    score: 500,
    xp: 25,
    phases: ['poison', 'teleport', 'volley'],
    phaseTimers: { poison: 6, teleport: 1, volley: 3 },
  },
};

const BOSS_ORDER = ['abomination', 'hiveQueen', 'plagueBearer'];

export function getBossForWave(wave) {
  const cycle = Math.floor((wave / 5 - 1) % BOSS_ORDER.length);
  return BOSS_ORDER[cycle];
}

export function getBossDef(bossId) {
  return BOSSES[bossId];
}
```

- [ ] **Step 2: Add boss spawning to wave system in `js/game.js`**

Add imports:
```javascript
import { getBossForWave, getBossDef } from './content/bosses.js';
import { bossSprite } from './render/sprite.js';
import { BossState } from './ecs/components.js';
```

Modify `_startNextWave()`:
```javascript
_startNextWave() {
  this.wave++;
  this.waveSubState = 'active';

  const isBossWave = this.wave % 5 === 0;
  if (isBossWave) {
    this._spawnBoss();
    this.waveTotal = 1;
    this.waveZombiesRemaining = 1;
    this.waveSpawned = 0;
  } else {
    this.waveTotal = 5 + this.wave * 3;
    this.waveZombiesRemaining = this.waveTotal;
    this.waveSpawned = 0;
  }
  this.waveSpawnTimer = 0;
}
```

Add `_spawnBoss()`:
```javascript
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
  this.world.addComponent(id, 'AI', ai);

  const sv = new ScoreValue(def.score);
  sv.isBoss = true;
  this.world.addComponent(id, 'ScoreValue', sv);

  const bs = new BossState(bossId);
  this.world.addComponent(id, 'BossState', bs);
}
```

- [ ] **Step 3: Implement boss AI in `aiSystem.js`**

Add boss handling inside the enemies loop:
```javascript
if (ai.type === 'boss') {
  handleBossAI(world, eid, pos, ai, playerPos, def, game);
  continue;
}
```

Add function:
```javascript
function handleBossAI(world, eid, pos, ai, playerPos, def, game) {
  const bs = world.getComponent(eid, 'BossState');
  if (!bs) return;

  const bDef = getBossDef(bs.bossId);
  bs.phaseTimer -= dt;

  const dx = playerPos.x - pos.x;
  const dy = playerPos.y - playerPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (bs.phaseTimer <= 0) {
    const phases = bDef.phases;
    const currentIdx = phases.indexOf(bs.phase);
    const nextIdx = (currentIdx + 1) % phases.length;
    bs.phase = phases[nextIdx];
    bs.phaseTimer = bDef.phaseTimers[bs.phase];
  }

  if (bs.phase === 'chase' || bs.phase === 'poison') {
    const vel = world.getComponent(eid, 'Velocity');
    if (vel && dist > ai.attackRange) {
      const dir = normalize(dx, dy);
      vel.vx = dir.x * ai.speed;
      vel.vy = dir.y * ai.speed;
    }
    if (bs.phase === 'poison' && dist <= bDef.attackRange) {
      const playerHealth = world.getComponent(game.playerId, 'Health');
      const perks = world.getComponent(game.playerId, 'PerkModifier');
      if (playerHealth) {
        const dmg = Math.max(1, 5 * dt - (perks ? perks.armor * dt : 0));
        playerHealth.hp -= dmg;
      }
    }
  }

  if (bs.phase === 'slam' && bs.phaseTimer > bDef.phaseTimers.slam - 0.5) {
    game.camera.shake(12, 0.5);
    if (dist <= 100) {
      const playerHealth = world.getComponent(game.playerId, 'Health');
      const perks = world.getComponent(game.playerId, 'PerkModifier');
      if (playerHealth) {
        playerHealth.hp -= Math.max(1, 30 - (perks ? perks.armor : 0));
      }
    }
  }

  if (bs.phase === 'summon' || bs.phase === 'spawn') {
    bs.spawnTimer -= dt;
    if (bs.spawnTimer <= 0) {
      bs.spawnTimer = bs.phase === 'summon' ? 5 : 8;
      for (let i = 0; i < 2; i++) {
        game._spawnEnemy(bs.phase === 'summon' ? 'runner' : 'shambler');
      }
    }
  }

  if (bs.phase === 'teleport' && bs.phaseTimer > bDef.phaseTimers.teleport - 0.1) {
    const angle = Math.random() * Math.PI * 2;
    const dist2 = 120 + Math.random() * 100;
    pos.x = clamp(playerPos.x + Math.cos(angle) * dist2, 60, ARENA_WIDTH - 60);
    pos.y = clamp(playerPos.y + Math.sin(angle) * dist2, 60, ARENA_HEIGHT - 60);
  }

  if (bs.phase === 'volley') {
    ai.attackTimer -= dt;
    if (ai.attackTimer <= 0) {
      ai.attackTimer = 0.5;
      const dir = normalize(dx, dy);
      for (let i = -1; i <= 1; i++) {
        const a = Math.atan2(dy, dx) + i * 0.3;
        const pdir = { x: Math.cos(a), y: Math.sin(a) };
        spawnEnemyProjectile(world, pos, pdir, { damage: bDef.damage, projectileSpeed: 220 }, eid);
      }
    }
  }
}
```

Add imports:
```javascript
import { getBossDef } from '../../content/bosses.js';
import { clamp } from '../../utils/math.js';
```

- [ ] **Step 4: Handle boss death drops**

In `damageSystem.js`, in the dead enemies loop, add boss handling:
```javascript
if (sv && sv.isBoss) {
  const drop = rollBossDrop();
  spawnDrop(world, pos.x, pos.y, drop);
  spawnXPOrb(world, pos.x, pos.y, 20, game);
  game.camera.shake(15, 0.5);
}
```

- [ ] **Step 5: Verify in browser**

Reach wave 5. The Abomination boss spawns with 800 HP. It chases, slams, and spawns shamblers. Killing it drops a weapon crate and grants big XP. Wave 10 spawns Hive Queen. Wave 15 spawns Plague Bearer.

- [ ] **Step 6: Commit**

```bash
git add js/content/bosses.js js/ecs/systems/aiSystem.js js/ecs/systems/damageSystem.js js/game.js
git commit -m "feat: boss system with 3 bosses on waves 5/10/15 cycling"
```

---

## Phase 6: UI + Polish

### Task 17: HUD

**Files:**
- Create: `js/ui/hud.js`
- Modify: `js/game.js`

- [ ] **Step 1: Implement `js/ui/hud.js`**

```javascript
export function drawHUD(ctx, game) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const health = game.playerId >= 0 ? game.world.getComponent(game.playerId, 'Health') : null;
  const weapon = game.playerId >= 0 ? game.world.getComponent(game.playerId, 'Weapon') : null;

  ctx.save();
  ctx.font = '14px monospace';

  if (health) {
    ctx.fillStyle = '#333';
    ctx.fillRect(12, 12, 200, 20);
    const ratio = Math.max(0, health.hp / health.maxHp);
    ctx.fillStyle = ratio > 0.5 ? '#4a7' : ratio > 0.25 ? '#fa0' : '#f44';
    ctx.fillRect(12, 12, 200 * ratio, 20);
    ctx.strokeStyle = '#888';
    ctx.strokeRect(12, 12, 200, 20);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(health.hp)} / ${health.maxHp}`, 112, 27);
  }

  const perks = game.playerId >= 0 ? game.world.getComponent(game.playerId, 'PerkModifier') : null;
  if (perks && perks.armor > 0) {
    ctx.fillStyle = '#88f';
    ctx.textAlign = 'left';
    ctx.fillText(`Armor: ${perks.armor}`, 12, 50);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  if (weapon) {
    const ammoText = weapon.magazine === Infinity
      ? `${weapon.weaponId.toUpperCase()}: ∞`
      : `${weapon.weaponId.toUpperCase()}: ${weapon.magazine} ${weapon.reloading ? '(reloading)' : ''}`;
    ctx.fillText(ammoText, 12, h - 16);
  }

  if (game.weaponSlots) {
    for (let i = 0; i < game.weaponSlots.length; i++) {
      ctx.fillStyle = i === game.activeSlot ? '#ff0' : '#888';
      ctx.fillText(`${i + 1}:${game.weaponSlots[i]}`, 12 + i * 100, h - 36);
    }
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = '16px monospace';
  ctx.fillText(`Wave ${game.wave}`, w - 12, 28);
  ctx.fillText(`Score: ${game.score}`, w - 12, 48);
  ctx.fillText(`Kills: ${game.kills}`, w - 12, 68);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0ff';
  ctx.font = '13px monospace';
  ctx.fillText(`Level ${game.level}  XP: ${game.xp || 0}/${(game.level + 1) * 10}`, 12, 70);

  ctx.textAlign = 'center';
  if (game.waveSubState === 'transition' && game.wave > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = '28px monospace';
    ctx.fillText(`Wave ${game.wave} Complete!`, w / 2, h / 2 - 30);
    ctx.font = '16px monospace';
    ctx.fillText(`Next wave in ${Math.ceil(game.waveTransitionTimer)}...`, w / 2, h / 2 + 10);
  }

  ctx.restore();
}

export function drawPerkSelection(ctx, game) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#fff';
  ctx.font = '32px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LEVEL UP!', w / 2, h / 2 - 120);
  ctx.font = '16px monospace';
  ctx.fillText('Choose a perk:', w / 2, h / 2 - 80);

  const cardW = 200;
  const cardH = 140;
  const gap = 24;
  const startX = w / 2 - (game.perkChoices.length * cardW + (game.perkChoices.length - 1) * gap) / 2;

  for (let i = 0; i < game.perkChoices.length; i++) {
    const perk = game.perkChoices[i];
    const x = startX + i * (cardW + gap);
    const y = h / 2 - cardH / 2;

    ctx.fillStyle = '#222';
    ctx.strokeStyle = '#4a7';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeRect(x, y, cardW, cardH);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`[${i + 1}] ${perk.name}`, x + cardW / 2, y + 30);

    ctx.font = '12px monospace';
    ctx.fillStyle = '#aaa';
    const nextTier = (game.perkTiers[perk.id] || 0) + 1;
    ctx.fillText(perk.desc(nextTier), x + cardW / 2, y + 60);

    ctx.fillStyle = '#666';
    ctx.fillText(`Tier ${nextTier}/${perk.maxTier}`, x + cardW / 2, y + 90);
  }

  ctx.restore();
}
```

- [ ] **Step 2: Wire HUD into `js/game.js`**

Add import:
```javascript
import { drawHUD, drawPerkSelection } from './ui/hud.js';
```

In `render()`, after the canvas draw but before pause overlay, add:
```javascript
if (this.state === 'playing') {
  drawHUD(this.ctx, this);
}
if (this.state === 'perkSelection') {
  drawHUD(this.ctx, this);
  drawPerkSelection(this.ctx, this);
}
```

Add perk selection keyboard input to `update()`:
```javascript
if (this.state === 'perkSelection') {
  if (this.input.justPressed('Digit1')) this._selectPerk(0);
  if (this.input.justPressed('Digit2')) this._selectPerk(1);
  if (this.input.justPressed('Digit3')) this._selectPerk(2);
}
```

- [ ] **Step 3: Verify in browser**

In-game: HP bar (top-left), wave counter & score (top-right), weapon info (bottom-left), level & XP (top-left below HP). When leveling up, three perk cards appear. Press 1/2/3 to choose.

- [ ] **Step 4: Commit**

```bash
git add js/ui/hud.js js/game.js
git commit -m "feat: in-game HUD with HP, weapon info, score, perk selection cards"
```

---

### Task 18: Main Menu

**Files:**
- Create: `js/ui/menu.js`
- Modify: `js/game.js`

- [ ] **Step 1: Implement `js/ui/menu.js`**

```javascript
import { getScores } from '../utils/storage.js';

export function showMainMenu(game) {
  const uiLayer = document.getElementById('ui-layer');
  uiLayer.innerHTML = '';

  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(15,15,15,0.95);color:#fff;font-family:monospace;';

  const title = document.createElement('h1');
  title.textContent = 'ZOMBIE SURVIVAL';
  title.style.cssText = 'font-size:48px;color:#f44;margin-bottom:8px;text-shadow: 2px 2px 0 #600;';
  container.appendChild(title);

  const sub = document.createElement('p');
  sub.textContent = 'Survive the horde. Collect weapons. Level up.';
  sub.style.cssText = 'font-size:14px;color:#888;margin-bottom:40px;';
  container.appendChild(sub);

  const startBtn = document.createElement('button');
  startBtn.textContent = 'START GAME';
  startBtn.style.cssText = 'font-size:24px;padding:16px 48px;cursor:pointer;font-family:monospace;background:#4a7;color:#fff;border:none;margin-bottom:32px;';
  startBtn.onmouseenter = () => startBtn.style.background = '#5c8';
  startBtn.onmouseleave = () => startBtn.style.background = '#4a7';
  startBtn.onclick = () => {
    uiLayer.innerHTML = '';
    game.start();
  };
  container.appendChild(startBtn);

  const controls = document.createElement('div');
  controls.style.cssText = 'font-size:13px;color:#666;line-height:2;text-align:center;margin-bottom:32px;';
  controls.innerHTML = `
    <strong style="color:#aaa">Controls</strong><br>
    WASD — Move &nbsp;|&nbsp; Mouse — Aim &nbsp;|&nbsp; Click — Shoot<br>
    1/2 — Switch weapons &nbsp;|&nbsp; R — Reload<br>
    Shift — Dash (when unlocked) &nbsp;|&nbsp; P/Esc — Pause
  `;
  container.appendChild(controls);

  const scores = getScores();
  if (scores.length > 0) {
    const boardTitle = document.createElement('h3');
    boardTitle.textContent = 'High Scores';
    boardTitle.style.cssText = 'color:#ff0;margin-bottom:8px;';
    container.appendChild(boardTitle);

    const board = document.createElement('div');
    board.style.cssText = 'font-size:13px;color:#aaa;line-height:1.8;text-align:left;';
    board.innerHTML = scores.map((s, i) =>
      `${i + 1}. ${s.name} — ${s.score} (Wave ${s.wave}, ${s.kills} kills)`
    ).join('<br>');
    container.appendChild(board);
  }

  uiLayer.appendChild(container);
}
```

- [ ] **Step 2: Wire menu into `js/game.js`**

Add import:
```javascript
import { showMainMenu } from './ui/menu.js';
```

Add to constructor, at the end:
```javascript
this._menuShown = false;
```

In `render()`, add menu rendering:
```javascript
if (this.state === 'menu' && !this._menuShown) {
  this._menuShown = true;
  showMainMenu(this);
}
```

Reset flag in `start()`:
```javascript
this._menuShown = false;
```

Also ensure the canvas renders a title-screen background in `draw()` when state is 'menu':
```javascript
if (this.state === 'menu') {
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
}
```

- [ ] **Step 3: Verify in browser**

Opening the page shows a main menu with "ZOMBIE SURVIVAL" title, Start button, controls hint, and high scores. Clicking Start begins the game.

- [ ] **Step 4: Commit**

```bash
git add js/ui/menu.js js/game.js
git commit -m "feat: main menu with start game, controls, high scores"
```

---

### Task 19: Audio System

**Files:**
- Create: `js/audio/audio.js`
- Modify: `js/game.js`
- Modify: `js/ecs/systems/weaponSystem.js` (play fire sounds)
- Modify: `js/ecs/systems/damageSystem.js` (play hit/death sounds)

- [ ] **Step 1: Implement `js/audio/audio.js`**

```javascript
let audioCtx = null;
let masterGain = null;

function ensureContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.3;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playTone(freq, duration, type = 'square', volume = 0.3) {
  const ctx = ensureContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function playNoise(duration, volume = 0.2) {
  const ctx = ensureContext();
  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  source.connect(gain);
  gain.connect(masterGain);
  source.start();
}

export function playFireSound(weaponId) {
  switch (weaponId) {
    case 'pistol': playTone(800, 0.06, 'square', 0.15); break;
    case 'shotgun': playNoise(0.12, 0.3); playTone(200, 0.1, 'sawtooth', 0.2); break;
    case 'smg': playTone(900, 0.03, 'square', 0.1); break;
    case 'rifle': playTone(600, 0.08, 'sawtooth', 0.2); playNoise(0.05, 0.15); break;
    case 'rocket': playNoise(0.2, 0.4); playTone(150, 0.3, 'sawtooth', 0.3); break;
    default: playTone(800, 0.06, 'square', 0.15);
  }
}

export function playHitSound() {
  playNoise(0.05, 0.1);
}

export function playExplosionSound() {
  playNoise(0.4, 0.5);
  playTone(80, 0.5, 'sawtooth', 0.3);
}

export function playLevelUpSound() {
  playTone(440, 0.1, 'sine', 0.2);
  setTimeout(() => playTone(660, 0.1, 'sine', 0.2), 100);
  setTimeout(() => playTone(880, 0.15, 'sine', 0.3), 200);
}

export function playZombieGroan() {
  playTone(80 + Math.random() * 40, 0.3, 'sawtooth', 0.05);
}

export function playPickupSound() {
  playTone(1200, 0.05, 'sine', 0.15);
  setTimeout(() => playTone(1600, 0.05, 'sine', 0.1), 50);
}
```

- [ ] **Step 2: Wire audio into systems**

In `weaponSystem.js`, add after firing:
```javascript
import { playFireSound } from '../../audio/audio.js';
// after emitMuzzleFlash:
playFireSound(wep.weaponId);
```

In `damageSystem.js`, add:
```javascript
import { playHitSound, playExplosionSound, playPickupSound } from '../../audio/audio.js';
// after emitBlood:
playHitSound();
// after emitExplosion:
playExplosionSound();
```

In `pickupSystem.js`, add:
```javascript
import { playPickupSound } from '../../audio/audio.js';
// after applying pickup:
playPickupSound();
```

In `game.js`, on level up (in checkLevelUp or _selectPerk):
```javascript
import { playLevelUpSound } from './audio/audio.js';
// in _generatePerkChoices:
playLevelUpSound();
```

- [ ] **Step 3: Verify in browser**

All sounds are synthesized (no external files needed). Shooting produces weapon-specific sounds. Hits make impacts. Explosions boom. Level up gets a chime.

- [ ] **Step 4: Commit**

```bash
git add js/audio/ js/ecs/systems/weaponSystem.js js/ecs/systems/damageSystem.js js/ecs/systems/pickupSystem.js js/game.js
git commit -m "feat: synthesized audio system with weapon, hit, explosion, and UI sounds"
```

---

### Task 20: Visual Polish + Final Integration

**Files:**
- Modify: `js/game.js` (screen shake on big events, damage flash)
- Modify: `js/ecs/systems/damageSystem.js` (camera shake on boss hits)

- [ ] **Step 1: Add damage flash overlay**

In `render()` in `js/game.js`, after HUD:
```javascript
if (this._damageFlash > 0) {
  this.ctx.fillStyle = `rgba(255, 0, 0, ${this._damageFlash * 0.3})`;
  this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  this._damageFlash -= 0.05;
}
```

Trigger flash on player damage. Add a `prevHp` tracker — if player HP dropped since last frame, set flash:
```javascript
if (this.playerId >= 0) {
  const health = this.world.getComponent(this.playerId, 'Health');
  if (health && health.hp < (this._prevHp || health.hp)) {
    this._damageFlash = Math.min(1, (this._prevHp - health.hp) / 20);
  }
  this._prevHp = health ? health.hp : 100;
}
```

Add to constructor:
```javascript
this._damageFlash = 0;
this._prevHp = 100;
```

- [ ] **Step 2: Add more camera shake triggers**

In `damageSystem.js`, when the boss hits the player (check if enemy AI type is 'boss'):
```javascript
game.camera.shake(6, 0.2);
```

When an exploder detonates near the player:
```javascript
game.camera.shake(10, 0.3);
```

- [ ] **Step 3: Performance check**

Open `http://localhost:3000` and play to wave 10+. The game should maintain 60 FPS. If it drops below, identify the bottleneck (likely the physics system's entity lookup).

If needed, optimize the `find()` call in `physicsSystem.js` by building an `entityMap`:
```javascript
const entityMap = new Map();
for (const entry of entities) entityMap.set(entry.eid, entry);
```
Replace `entities.find((e) => e.eid === bEid)` with `entityMap.get(bEid)`.

- [ ] **Step 4: Full playtest**

Play a full run: Main menu → Wave 1 (shamblers) → Pick up weapon drops → Level up → Wave 5 (boss) → Continue to wave 10+ → Die → Game over → Save score → Play again. Verify:

- [ ] WASD movement works smoothly
- [ ] Mouse aim + click to shoot works with all weapons
- [ ] Bullets hit zombies and show knockback, blood particles
- [ ] XP orbs fly to player, level up triggers perk selection
- [ ] Perk effects apply correctly (damage, fire rate, speed, etc.)
- [ ] Weapon drops and switches work (1/2 keys)
- [ ] Boss waves spawn correctly (waves 5, 10, 15)
- [ ] Boss AI cycles through phases
- [ ] Score increments correctly
- [ ] Game over triggers on death
- [ ] High scores persist across sessions
- [ ] Audio plays for all actions
- [ ] Screen shake on big hits
- [ ] Damage flash on player hit
- [ ] Pause/resume works (P/Esc)
- [ ] Main menu shown on load and game over

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: visual polish, damage flash, perf optimization, full game loop complete"
```

---

## Completion Checklist

After all 20 tasks, verify against the spec's success criteria:

- [ ] **60 FPS with 100+ zombies** — confirmed in playtest
- [ ] **Complete run: menu → waves → perks → boss → death → leaderboard** — confirmed
- [ ] **Physics: no clipping, knockback visible, bullets respect rotation** — confirmed
- [ ] **Perk selection on level-up, stacking works** — confirmed
- [ ] **High scores persist in localStorage** — confirmed