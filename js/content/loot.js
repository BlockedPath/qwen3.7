export function rollEnemyDrop(type, wave) {
  if (type === 'brute') {
    if (Math.random() < 0.15) return { type: 'health', value: 25 };
  }
  if (type === 'spitter' || type === 'shambler') {
    if (Math.random() < 0.1) return { type: 'ammo' };
  }
  if (wave >= 3 && Math.random() < 0.02) {
    const weapons = ['shotgun', 'smg', 'rifle', 'rocket'];
    return { type: 'weapon', weaponId: weapons[Math.floor(Math.random() * weapons.length)] };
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
