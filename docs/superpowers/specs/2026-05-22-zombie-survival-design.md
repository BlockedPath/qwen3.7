# Zombie Survival — Game Design Spec

**Date:** 2026-05-22
**Project:** Zombie Survival (top-down twin-stick shooter)
**Stack:** Vanilla HTML5 Canvas + JavaScript (ES modules), no framework, no build step

## 1. Overview

A browser-based top-down zombie shooter where the player runs around an arena, shoots endless waves of zombies, collects weapons, levels up to pick perks, and faces periodic boss encounters. There is no end goal — the player survives as long as possible, and is scored on zombies killed + waves cleared. A local high score board persists via `localStorage`.

### Core Pillars
- **Endless, escalating difficulty** — waves grow harder, but perks grow in power too, keeping tension without hopelessness
- **Punchy physics** — knockback, momentum, collisions, and particle effects so every shot feels impactful
- **Meaningful choices** — perk picks per level-up create emergent builds each run

## 2. Controls & Perspective

- **Perspective:** Top-down 2D bird's-eye view
- **Camera:** Follows the player, centered on screen. Arena is a fixed bounded space.
- **Controls:**
  - `WASD` — move (8-directional, normalized when diagonal)
  - `Mouse cursor` — aim direction
  - `Left click` (hold) — shoot (auto-fire for automatic weapons)
  - `R` — reload (when applicable)
  - `Shift` — dash (when Dash perk is acquired, cooldown-based)
  - `P` or `Esc` — pause
  - `1-3` — switch weapons (when carrying multiple)

## 3. Technical Architecture

### 3.1 Entity Component System (ECS)

Custom lightweight ECS, no external library.

- **Entity:** A unique numeric ID referencing a set of component instances.
- **Component:** Plain data objects. Key components:
  - `Position` (x, y), `Velocity` (vx, vy), `Rotation`, `Sprite`, `Health`, `Collider` (circle or AABB), `AI` (wander, chase, projectile, boss), `Weapon` (current weapon id, ammo, cooldown), `Pickup` (type + payload), `Particle`, `InputReceiver`, `ScoreValue`, `PerkEffect`, `BossState`.
- **System:** A function that iterates over a queried set of entities. Systems:
  - `InputSystem` — poll keyboard/mouse, write to the player's `InputReceiver`.
  - `MovementSystem` — integrate velocity → position, apply friction and max-speed clamps.
  - `PhysicsSystem` — handle collisions between `Collider`-bearing entities, apply knockback, resolve overlaps.
  - `AISystem` — for zombie/boss entities, choose movement targets and fire actions.
  - `WeaponSystem` — spawn bullets/projectiles, manage ammo & cooldowns.
  - `DamageSystem` — process damage events, apply armor, crit, effects (bleed, freeze, poison).
  - `ParticleSystem` — emit and render particles (blood, muzzle flash, explosion, XP orbs).
  - `RenderSystem` — sprite rendering with `imageSmoothingEnabled=false`, camera transform, draw order by y-position.
  - `UISystem` — HUD, perk selection modal, menus, leaderboard (canvas overlay or DOM).
- **World:** Manages entity creation/destruction and component storage.

### 3.2 Physics Engine

Custom 2D physics:
- **Collision shapes:** AABB for walls/crates; circles for entities/bullets (cheaper distance checks).
- **Broad phase:** Uniform spatial grid (cell size ~64px) to cull pairs before narrow-phase tests.
- **Narrow phase:** Circle-circle and circle-AABB intersection tests with penetration depth.
- **Resolution:** Positional correction (separate overlapping entities) + impulse-based velocity response with restitution and knockback.
- **Properties per collider:** `mass`, `restitution`, `friction`, `isStatic` (walls), `knockbackFactor`.

### 3.3 Rendering

- Canvas element sized to window (resize handler), internal resolution scaled for pixel-art crispness.
- `ctx.imageSmoothingEnabled = false` on all image draws.
- Pixel-art sprites rendered at integer coordinates after camera transform to avoid sub-pixel blur.
- Camera follows player with optional smoothing; clamped to arena bounds.
- Screen shake via temporary camera offset on big hits (explosion, boss slam).

### 3.4 Audio

Web Audio API:
- Pre-loaded audio buffers for SFX (gunshots, hits, explosions, level-up chime, zombie groans).
- `AudioContext` with gain node for master volume.
- Spatial attenuation optional for first pass; keep simple.

### 3.5 Input & Persistence

- Keyboard via `keydown`/`keyup` tracking an active-key Set.
- Mouse via `mousemove` + `mousedown`/`mouseup`; pointer lock optional but not required.
- High score list (top 10) stored in `localStorage` as JSON array of `{score, wave, kills, date}`.

## 4. Game Loop & State

### 4.1 State Machine

`Menu → Playing → (Paused) → GameOver → Menu`

During `Playing`, substates:
- `WaveActive` — zombies spawning, combat
- `WaveTransition` — short breather (3s) with "Wave N complete" banner
- `PerkSelection` — modal pause when player levels up; pick one of three perks

### 4.2 Wave System

- Starts at wave 1.
- Each wave has: zombie count (scales with wave), enemy-type probabilities, spawn rate.
- A wave ends when all spawned zombies from that wave are killed (or the boss is killed on boss waves).
- Every **5th wave** is a boss wave — single boss + light minion spawns (shamblers trickle in during the boss fight).
- After each wave: brief transition, then next wave spawns from arena edges.

### 4.3 Difficulty Curve

- Zombie count: `baseCount + wave * multiplier`, capped but with diminishing caps at high waves so game stays fun.
- Enemy HP and speed scale mildly with wave (e.g., +5% per wave, capped at +100% around wave 20, then plateau).
- Player's accumulated perks should roughly offset the monster scaling to keep survival viable but tense.

## 5. Weapons

Five weapons, each defined as a data record:

| Weapon | Fire Rate | Damage/Shot | Spread | Magazine | Ammo Source | Special |
|--------|-----------|-------------|--------|----------|-------------|---------|
| Pistol (starter) | Fast (250ms) | 10 | ±3° | ∞ | Infinite | None |
| Shotgun | Slow (700ms) | 6x5 pellets | ±18° cone | 6 | Pickup | 2x knockback |
| SMG | Very fast (80ms) | 6 | ±12° | 30 | Pickup | Burst spray |
| Rifle | Medium (400ms) | 40 | ±1° | 8 | Pickup | Pierces 1 enemy |
| Rocket | Very slow (1200ms) | 150 (AoE) | 0 | 3 | Pickup | Projectile + 80px explosion radius |

- Player starts with pistol.
- Other weapons drop as loot crates or from boss kills (guaranteed drop).
- Non-pistol weapons have finite magazines; empty magazines auto-reload in 1.5s (or manually via `R`). Pistol never reloads.
- Player can carry up to 2 non-pistol weapons (3 total including pistol) and switch with `1`/`2`/`3`.

## 6. Enemies

Four zombie archetypes + one hazard type, plus three bosses.

### Zombie Types
- **Shambler:** Slow, 30 HP. Baseline zombie — melee reach, basic AI.
- **Runner:** 2× speed, 15 HP. Appears from wave 3+.
- **Brute:** 0.6× speed, 90 HP, high knockback resistance. Wave 5+.
- **Spitter:** 0.9× speed, 20 HP, lob acid projectile every 2.5s, fragile. Wave 4+.
- **Exploder:** 1.3× speed, 10 HP, detonates within 64px of player dealing 40 damage, warning glow before detonation. Wave 7+.

### Bosses (every 5 waves, one at a time, cycling)
- **Abomination (wave 5, 15, 25, …):** Large sprite, slow. Attacks: ground slam (shockwave), melee swipes. Spawns 1 shambler every 8s. ~800 HP.
- **Hive Queen (wave 10, 20, 30, …):** Mid-speed. Attacks: spawns runners (2 every 5s), acid pools. ~600 HP.
- **Plague Bearer (wave 15 first then every 5 waves):** Poison aura damages player within 96px. Teleports every 8s. Lob 3-acid volley. ~700 HP.

Boss HP scales +20% per cycle.

## 7. Perks

Picked 1-of-3 on each level-up. Stacking (tiers) allowed for the same perk.

| Perk | Effect per Tier | Max Tiers |
|------|-----------------|-----------|
| Damage Up | +15% weapon damage | 5 |
| Fire Rate Up | +12% fire rate | 5 |
| Move Speed | +15% move speed | 4 |
| Max Health | +25 HP (and heal 25) | 5 |
| Armor | -3 damage taken (flat) | 4 |
| Regeneration | +1 HP/sec | 3 |
| Magnetism | +60px pickup attraction radius | 3 |
| Crit Chance | +10% crit (2× damage) | 4 |
| Piercing Shots | +1 enemy pierced per bullet | 3 |
| Cryo Rounds | -30% enemy speed on hit, 2s duration | 3 |
| Explosive Rounds | +40px explosion radius on bullet impact (20 damage) | 2 |
| Dash | Unlock Shift-dash, 3s cooldown; subsequent tiers -0.5s cooldown | 3 |

Perk implementation via a `PerkModifier` component that multiplies base values in the relevant system. This keeps effects composable without class hierarchies.

**Selection rules:**
- On level-up, show 3 distinct perks at their next tier (e.g., if Damage Up tier 0 → offer tier 1; if tier 2 → offer tier 3).
- Perks at max tier are excluded from the pool; if too few perks remain, fill remaining slots with a guaranteed health pack or small XP bonus.
- The perk choices are drawn uniformly at random from the eligible pool each level-up.

## 8. Loot & Drops

- Small XP orbs fly toward player after each kill (magnetism perks enhance this).
- Health packs (rare drop from Brutes and all bosses).
- Ammo for current weapons (from Shamblers, Spitters).
- Weapon crate (guaranteed boss drop; small chance from later waves).
- Perk selection is triggered exclusively by XP level-up, not from pickups.

## 9. UI / HUD

Canvas + DOM hybrid:
- **In-game HUD (canvas):** Top-left: HP bar, armor. Bottom: current weapon icon + ammo. Top-right: wave counter + score. Bottom-right: active perk icons (compact).
- **Perk selection (DOM modal):** Three cards with perk name, description, current tier. Click or press 1/2/3.
- **Game-over screen:** Final score, wave reached, kills. Prompt to enter name for leaderboard. Replay button.
- **Main menu:** Title, Start, Controls hint, High Scores.

## 10. Scoring

`Score = (zombiesKilled × 1) + (wavesCleared × 100) + (bossesKilled × 500)`

Stored in `localStorage` as top-10 list with name, score, wave, kills, date.

## 11. Project Structure

```
zombie-game/
├── index.html
├── css/style.css
├── js/
│   ├── main.js             # bootstrap, requestAnimationFrame loop
│   ├── game.js             # Game class, state machine
│   ├── ecs/
│   │   ├── world.js        # Entity/Component storage, queries
│   │   ├── components.js   # Component class definitions
│   │   └── systems/        # One file per system
│   ├── physics/
│   │   └── engine.js       # Collision, impulses, knockback
│   ├── content/
│   │   ├── weapons.js      # Weapon data definitions
│   │   ├── enemies.js      # Zombie archetype data
│   │   ├── perks.js        # Perk definitions + tier logic
│   │   ├── bosses.js       # Boss definitions + AI states
│   │   └── loot.js         # Drop tables
│   ├── ui/
│   │   ├── hud.js
│   │   ├── menu.js
│   │   └── leaderboard.js
│   ├── render/
│   │   ├── camera.js
│   │   ├── sprite.js       # Sprite batch, pixel-art helpers
│   │   └── particles.js
│   ├── audio/
│   │   └── audio.js        # Web Audio wrappers
│   └── utils/
│       ├── input.js        # Keyboard + Mouse polling
│       ├── math.js         # Vec2, clamp, lerp, rng
│       └── storage.js      # localStorage wrapper
└── assets/
    ├── sprites/            # PNG sprite sheets
    └── audio/              # WAV/MP3 SFX
```

## 12. Out of Scope

- Multiplayer / network play
- Backend server (everything is local)
- Touch controls / mobile
- Procedurally generated maps (single fixed arena)
- Save/resume mid-run
- Monetization / ads
- Music (SFX only in v1)

## 13. Success Criteria

- Game runs at 60 FPS with 100+ simultaneous zombies in a modern browser
- Player can play a complete run: menu → waves → perks → boss → death → leaderboard
- Physics feel correct: no clipping, knockback visible, bullets respect rotation
- Perk selection triggers reliably on level-up and stacking works as specified
- High score list persists across browser sessions
