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
