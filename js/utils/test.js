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
