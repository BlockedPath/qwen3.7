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
  const shuffled = [...eligible].sort(() => Math.random() - 0.5);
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
      perks.dashCooldown = Math.max(1.5, perks.dashCooldown - 0.5);
      break;
  }
}
