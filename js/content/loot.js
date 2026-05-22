export function rollEnemyDrop(type, wave) {
  if (type === 'brute') {
    if (Math.random() < 0.35) return { type: 'health', value: 25 };
    if (Math.random() < 0.25) {
      return rollRandomWeapon();
    }
  }
  if (type === 'spitter' || type === 'shambler' || type === 'runner') {
    if (Math.random() < 0.15) return { type: 'ammo' };
  }
  if (type === 'exploder') {
    if (Math.random() < 0.2) return { type: 'ammo' };
  }
  if (wave >= 2 && Math.random() < 0.04) {
    return rollRandomWeapon();
  }
  return null;
}

function rollRandomWeapon() {
  const weapons = ['shotgun', 'smg', 'rifle', 'rocket'];
  return { type: 'weapon', weaponId: weapons[Math.floor(Math.random() * weapons.length)] };
}

export function rollBossDrop() {
  const weapons = ['shotgun', 'smg', 'rifle', 'rocket'];
  return { type: 'weapon', weaponId: weapons[Math.floor(Math.random() * weapons.length)] };
}
