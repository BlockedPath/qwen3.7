export function rollEnemyDrop(type, wave) {
  if (type === 'brute') {
    if (Math.random() < 0.15) return { type: 'health', value: 25 };
  }
  if (type === 'spitter' || type === 'shambler') {
    if (Math.random() < 0.1) return { type: 'ammo' };
  }
  return null;
}
