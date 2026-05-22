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
