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
